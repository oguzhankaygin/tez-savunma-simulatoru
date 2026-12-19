import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { dosyaBagla, ACIK_SINIR, docxMetni, dosyaTuru, metniTemizle, pdfSayfaMetni, pdfSayfalariBirlestir, wordXmlMetni, metinDosyasiOku, METIN_SINIRI } from '../docs/lib/metin-dosya.js';

function zip(dosyalar, sikistir = true) {
  const yerel = [];
  const merkez = [];
  let konum = 0;
  for (const [ad, icerik] of Object.entries(dosyalar)) {
    const adB = Buffer.from(ad);
    const ham = Buffer.from(icerik);
    const veri = sikistir ? deflateRawSync(ham) : ham;
    const y = Buffer.alloc(30);
    y.writeUInt32LE(0x04034b50, 0); y.writeUInt16LE(sikistir ? 8 : 0, 8);
    y.writeUInt32LE(veri.length, 18); y.writeUInt32LE(ham.length, 22); y.writeUInt16LE(adB.length, 26);
    const m = Buffer.alloc(46);
    m.writeUInt32LE(0x02014b50, 0); m.writeUInt16LE(sikistir ? 8 : 0, 10);
    m.writeUInt32LE(veri.length, 20); m.writeUInt32LE(ham.length, 24); m.writeUInt16LE(adB.length, 28);
    m.writeUInt32LE(konum, 42);
    yerel.push(y, adB, veri);
    merkez.push(m, adB);
    konum += 30 + adB.length + veri.length;
  }
  const merkezB = Buffer.concat(merkez);
  const son = Buffer.alloc(22);
  son.writeUInt32LE(0x06054b50, 0); son.writeUInt16LE(Object.keys(dosyalar).length, 8);
  son.writeUInt16LE(Object.keys(dosyalar).length, 10); son.writeUInt32LE(merkezB.length, 12); son.writeUInt32LE(konum, 16);
  const tum = Buffer.concat([...yerel, merkezB, son]);
  return tum.buffer.slice(tum.byteOffset, tum.byteOffset + tum.length);
}

const XML = '<?xml version="1.0"?><w:document><w:body>'
  + '<w:p><w:pPr><w:pStyle w:val="Baslik"/></w:pPr><w:r><w:t>Ayşe Yılmaz</w:t></w:r></w:p>'
  + '<w:p><w:r><w:t xml:space="preserve">Python &amp; SQL </w:t></w:r><w:r><w:tab/><w:t>Git</w:t></w:r></w:p>'
  + '<w:p/><w:tbl><w:tr><w:tc><w:p><w:r><w:t>Staj</w:t><w:br/><w:t>2025 &#8211; Ankara</w:t></w:r></w:p></w:tc></w:tr></w:tbl>'
  + '</w:body></w:document>';

test('dosya türü uzantı veya MIME ile bulunur', () => {
  assert.equal(dosyaTuru('METIN.PDF'), 'pdf');
  assert.equal(dosyaTuru('metin.docx'), 'docx');
  assert.equal(dosyaTuru('x', 'text/plain'), 'txt');
  assert.equal(dosyaTuru('metin.doc'), null);
  assert.equal(dosyaTuru('metin.pages'), null);
});

test('Word XML paragraf, sekme, satır sonu ve varlıkları korur', () => {
  assert.equal(wordXmlMetni(XML), 'Ayşe Yılmaz\nPython & SQL \tGit\n\nStaj\n2025 – Ankara\n');
});

test('docx sıkıştırılmış ve sıkıştırılmamış okunur', async () => {
  const beklenen = metniTemizle(wordXmlMetni(XML)).metin;
  for (const sikistir of [true, false]) {
    const metin = await docxMetni(zip({ '[Content_Types].xml': '<Types/>', 'word/document.xml': XML }, sikistir));
    assert.equal(metniTemizle(metin).metin, beklenen);
  }
  assert.equal(beklenen, 'Ayşe Yılmaz\nPython & SQL Git\n\nStaj\n2025 – Ankara');
});

test('bozuk veya belgesiz zip anlaşılır hata verir', async () => {
  await assert.rejects(docxMetni(new ArrayBuffer(10)), /Word dosyası okunamadı/);
  await assert.rejects(docxMetni(zip({ 'a.txt': 'x' })), /Word dosyası okunamadı/);
  const kesik = new Uint8Array(zip({ 'word/document.xml': XML }, false));
  new DataView(kesik.buffer).setUint32(kesik.length - 22 - 46 - 'word/document.xml'.length + 20, 1_000_000, true);
  await assert.rejects(docxMetni(kesik.buffer), /Word dosyası okunamadı/);
  const bozuk = new Uint8Array(zip({ 'word/document.xml': XML }));
  bozuk.fill(0xff, 30 + 'word/document.xml'.length, 30 + 'word/document.xml'.length + 8);
  await assert.rejects(docxMetni(bozuk.buffer), /Word dosyası okunamadı/);
});

test('temizleme denetim karakterlerini atar, boşlukları sadeleştirir ve sınırlar', () => {
  assert.deepEqual(metniTemizle('﻿A\u0000  B\r\n\r\n\r\n\r\nC­'), { metin: 'A B\n\nC', kisaltildi: false });
  const uzun = metniTemizle('ğ'.repeat(METIN_SINIRI + 5));
  assert.equal([...uzun.metin].length, METIN_SINIRI);
  assert.equal(uzun.kisaltildi, true);
});

test('pdf.js öğeleri satırlara dizilir', () => {
  assert.equal(pdfSayfaMetni([{ str: 'Ali', hasEOL: false }, { str: ' Veli', hasEOL: true }, { str: 'Java' }]), 'Ali Veli\nJava');
});

test('metinDosyasiOku tür, boyut ve boş içerik denetler', async () => {
  const dosya = (icerik, ad, boyut) => ({ name: ad, type: '', size: boyut ?? icerik.length, arrayBuffer: async () => new TextEncoder().encode(icerik).buffer });
  assert.deepEqual(await metinDosyasiOku(dosya('Ali\n\nPython', 'metin.txt')), { metin: 'Ali\n\nPython', kisaltildi: false, tur: 'txt', atlananSayfa: 0 });
  await assert.rejects(metinDosyasiOku(dosya('x', 'metin.doc')), /Yalnızca/);
  await assert.rejects(metinDosyasiOku(dosya('x', 'metin.txt', 16 * 1024 * 1024)), /15 MB/);
  await assert.rejects(metinDosyasiOku(dosya('  \n ', 'metin.txt')), /metin bulunamadı/);
});

test('beyan edilen boyutu küçük gösteren ZIP bombası akışta durdurulur', async () => {
  const bomba = new Uint8Array(zip({ 'word/document.xml': 'a'.repeat(ACIK_SINIR + 1024) }));
  const dv = new DataView(bomba.buffer);
  const m = bomba.length - 22 - 46 - 'word/document.xml'.length;
  dv.setUint32(m + 24, 100, true);
  await assert.rejects(docxMetni(bomba.buffer), /Word dosyası okunamadı/);
});

test('Markdown okunur, maxlength sınırında emoji bölünmez', async () => {
  const dosya = new File(['# Giriş\n', 'a'.repeat(99991), '😀'], 'tez.MD');
  const sonuc = await metinDosyasiOku(dosya);
  assert.equal(sonuc.metin, '# Giriş\n' + 'a'.repeat(99991));
  assert.ok(sonuc.kisaltildi);
});

test('PDF kenarları temizlenir, başlıklar ve gövdedeki sayı ayrı kalır', () => {
  const sayfalar = [1, 2, 3].map(no => pdfSayfaMetni([
    'Örnek Üniversitesi', ['1. GİRİŞ', '2.1 Yöntem', 'Tablo 3.'][no - 1],
    'Araş-', 'tırmanın temel', 'bulguları', '42', 'Şekil 2.', 'açıklama ' + no, 'Tez dizisi', String(no)
  ].map(str => ({ str, hasEOL: true }))));
  assert.equal(pdfSayfalariBirlestir(sayfalar), ['1. GİRİŞ', '2.1 Yöntem', 'Tablo 3.']
    .map((baslik, i) => baslik + '\nAraştırmanın temel bulguları\n42\nŞekil 2.\naçıklama ' + (i + 1)).join('\n'));
  assert.equal(pdfSayfalariBirlestir(['1\nÖzet\n2']), '1\nÖzet\n2');
});

test('aktarım sırası, sıfırlama, kullanıcı düzenlemesi ve bayt sınırı korunur', async t => {
  const alan = Object.assign(new EventTarget(), { value: '', form: new EventTarget() });
  const giris = new EventTarget();
  const durum = {};
  dosyaBagla(alan, giris, durum, 5);
  let bildirim = 0;
  alan.addEventListener('input', olay => { if (olay.bubbles) bildirim++; });
  const bekle = () => new Promise(resolve => setImmediate(resolve));
  function sec(metin) {
    const { promise, resolve } = Promise.withResolvers();
    giris.files = [{ name: 'tez.txt', arrayBuffer: () => promise }];
    giris.dispatchEvent(new Event('change'));
    return () => resolve(new TextEncoder().encode(metin).buffer);
  }
  const eski = sec('eski');
  sec('ğğğ')();
  await bekle();
  assert.match(durum.textContent, /kısaltıldı/);
  globalThis.window = { confirm: t.mock.fn(() => false) };
  t.after(() => { delete globalThis.window; });
  eski();
  await bekle();
  assert.equal(window.confirm.mock.callCount(), 0);
  sec('diğer')();
  await bekle();
  assert.equal(window.confirm.mock.callCount(), 1);
  assert.equal(alan.value, 'ğğ');
  for (const hedef of [alan, alan.form]) {
    const bitir = sec('geç');
    alan.value = '';
    hedef.dispatchEvent(new Event(hedef === alan ? 'input' : 'reset'));
    bitir();
    await bekle();
    assert.equal(alan.value, '');
    assert.equal(durum.textContent, '');
  }
  assert.equal(bildirim, 1);
});

test('kenardaki yıl ve negatif değer korunur, sıralı sayfa numarası atılır', () => {
  const tek = pdfSayfalariBirlestir(['Bulgular\n2024\nkatılımcı sayısı arttı.\nOrtalama değişim\nşöyledir.\n-12']);
  assert.match(tek, /2024/);
  assert.match(tek, /-12/);
  const sayfalar = [1, 2, 3].map(no => `Gövde ${no} birinci satır.\nKontrol grubu\nikinci cümle burada.\nüçüncü cümle burada.\ndördüncü cümle burada.\nbeşinci cümle.\n${no + 4}`);
  const metin = pdfSayfalariBirlestir(sayfalar);
  assert.equal(metin.match(/Kontrol grubu/g)?.length, 3);
  assert.doesNotMatch(metin, /(^|\n)[567](\n|$)/);
});

test('sunum PDF sayfaları ve ayraçlar ayrı bölüm olarak kalır', () => {
  assert.equal(pdfSayfalariBirlestir(['Giriş metni\n[slayt]\nYeni bölüm', 'İkinci slayt\nsürüyor']),
    'Giriş metni\n[slayt]\nYeni bölüm İkinci slayt sürüyor');
  assert.equal(pdfSayfalariBirlestir(['Birinci slayt\nsürüyor', 'İkinci slayt\nsürüyor'], { sayfaAyir: true }),
    'Birinci slayt sürüyor\n\nİkinci slayt sürüyor');
  assert.equal(pdfSayfalariBirlestir(['Metin\n---\nsonraki\n# Başlık\ngövde']), 'Metin\n---\nsonraki\n# Başlık\ngövde');
});

test("iki sayfalık belgede sayfa numarasının yanındaki tekrar eden dergi satırı atılır", () => {
  const sayfa = no => `Gövde ${no} birinci.\nikinci satır.\nüçüncü satır.\ndördüncü satır.\nEğitim Dergisi, 2025\n${no}`;
  const metin = pdfSayfalariBirlestir([sayfa(1), sayfa(2)]);
  assert.doesNotMatch(metin, /Eğitim Dergisi/);
  assert.match(metin, /Gövde 2 birinci/);
});
