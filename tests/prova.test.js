import test from 'node:test';
import assert from 'node:assert/strict';
import { alanlar, kategoriler, containsTerm, soruBankasi, soruSec } from '../docs/lib/sorular.js';
import { kuralGeriBildirimi, markdownRapor, raporOlustur } from '../docs/lib/prova.js';
import { oturumBaslat, sureBilgisi, yanitKaydet } from '../docs/lib/oturum.js';

const input = { ozet: 'Araştırma özeti', alan: 'Mühendislik', tur: 'Bitirme projesi', sure: '10' };
const soru = { soru: 'Alan sınırı nedir?', kategori: 'Sınırlılıklar', terimler: ['örneklem'] };
const flags = (answer, question = soru) => kuralGeriBildirimi(answer, question).map(item => item.id);

test('bankada her kategoriden altı ve her zorluktan soru bulunur', () => {
  assert.ok(soruBankasi.length >= 60);
  assert.equal(new Set(soruBankasi.map(item => item.id)).size, soruBankasi.length);
  for (const kategori of kategoriler) {
    const group = soruBankasi.filter(item => item.kategori === kategori);
    assert.ok(group.length >= 6);
    assert.deepEqual([...new Set(group.map(item => item.zorluk))].sort(), [1, 2, 3]);
  }
  assert.ok(soruBankasi.every(item => item.alanlar.length && item.alanlar.every(alan => alanlar.includes(alan)) &&
    item.terimler.length && item.ipucu.length > 0));
});

test('aynı tohum aynı soruları ve sıralamayı verir, süre soru sayısını belirler', () => {
  assert.deepEqual(soruSec(input, 12), soruSec(input, 12));
  assert.notDeepEqual(soruSec(input, 12).map(item => item.id), soruSec(input, 13).map(item => item.id));
  for (const [sure, length] of [[10, 5], [20, 8], [30, 10]]) {
    for (const alan of alanlar) {
      const result = soruSec({ ...input, alan, sure }, 12);
      assert.equal(result.length, length);
      assert.equal(new Set(result.map(item => item.id)).size, length);
      assert.ok(result.every(item => item.alanlar.includes(alan) && !item.soru.includes('{')));
      assert.ok(result.every((item, index) => index === 0 || result[index - 1].score >= item.score));
    }
  }
});

test('özetteki yöntemler ilgili soruları öne çıkarır ve yer tutucuyu doldurur', () => {
  for (const [ozet, ids] of [
    ['ANKETLE örneklem ve ölçek ölçüldü.', ['4-2', '6-3']],
    ['Makine öğrenmesiyle tahmin yaptık.', ['3-4', '6-5']],
    ['Deneyde aynı ölçüm tekrarlandı.', ['3-3']],
    ['NİTEL görüşmeler yapıldı.', ['3-6', '4-5']]
  ]) {
    const result = soruSec({ ...input, ozet }, 12);
    for (const id of ids) assert.ok(result.slice(0, 4).some(item => item.id === id), id);
    assert.match(result.find(item => item.id === '3-1').soru, /“.+” yaklaşımını/u);
  }
  const result = soruSec(input, 12);
  assert.ok(result.every(item => item.konular.length === 0));
  const taslak = 'Deney';
  assert.ok(soruSec({ ...input, taslak }, 12).some(item => item.id === '3-3'));
});

test('Türkçe harfler ve yaygın ekler tanınır, başka sözcüğün parçası eşleşmez', () => {
  assert.ok(containsTerm('NİTEL veriler', 'nitel'));
  assert.ok(containsTerm('ÖRNEKLEMİ', 'örneklem'));
  assert.ok(containsTerm('makine öğrenmesiyle', 'makine öğrenmesi'));
  assert.equal(containsTerm('deneyimsel desen', 'deney'), false);
  assert.equal(containsTerm('fabrikasyon', 'kasyon'), false);
});

test('kısa yanıt eşiği 25 sözcüktür', () => {
  assert.ok(flags('sözcük '.repeat(24)).includes('kisa'));
  assert.ok(!flags('sözcük '.repeat(25)).includes('kisa'));
});

test('kanıt uyarısı sayı ve belirteç bulunmadığında çıkar', () => {
  assert.ok(flags('Böyle düşündüm.').includes('kanit'));
  assert.ok(!flags('32 kişi katıldı.').includes('kanit'));
  assert.ok(!flags('ÖLÇÜMLER bunu destekliyor.').includes('kanit'));
  assert.ok(flags('Ölçümsel yaklaşımı seçtim.').includes('kanit'));
});

test('belirsizlik kalıpları sözcük sınırlarıyla yakalanır', () => {
  for (const phrase of ['BİLMİYORUM.', 'Emin değilim.', 'Fikrim yok.']) {
    assert.ok(flags(phrase).includes('belirsizlik'));
  }
  assert.ok(!flags('Emin değildim ama ölçtüm.').includes('belirsizlik'));
});

test('sınırlılığı inkâr eden kalıp yalnızca sınırlılık sorularında işaretlenir', () => {
  assert.ok(flags('Hiçbir SINIRLILIK yoktur.').includes('sinir'));
  assert.ok(flags('Sınırlılığımız yok.').includes('sinir'));
  assert.ok(!flags('Bu sınırlılık yok sayılamaz.').includes('sinir'));
  assert.ok(!flags('Sınırlılık yok.', { ...soru, kategori: 'Etik' }).includes('sinir'));
  assert.ok(!flags('Sınırlılık, yalnızca bir kez ölçmemizdi.').includes('sinir'));
});

test('terim uyarısı yalnızca ilgili terimlerden hiçbiri geçmediyse çıkar', () => {
  assert.ok(flags('Örnek olarak şunu verdim.').includes('terim'));
  assert.ok(!flags('Örneklemi genişlettim.').includes('terim'));
  assert.ok(!flags('Örnek.', { ...soru, terimler: [] }).includes('terim'));
});

test('soru kaydı olmayan oturumda soru başına süre sıfırdır', () => {
  assert.deepEqual(sureBilgisi({ kayitlar: [], sure: '10', bitis: 601000 }, 1000), {
    kalan: 600, soruBasi: 0
  });
});

test('oturum süresi, sesli yanıt ve rapor hesapları', () => {
  const oturum = oturumBaslat(input, 1000, 12);
  assert.deepEqual(sureBilgisi(oturum, 1000), { kalan: 600, soruBasi: 120 });
  assert.deepEqual(sureBilgisi(oturum, 601100), { kalan: 0, soruBasi: 120 });
  yanitKaydet(oturum, '', true);
  assert.equal(oturum.asama, 'puan');
  assert.equal(oturum.kayitlar[0].sesli, true);
  assert.deepEqual(oturum.kayitlar[0].geriBildirim, []);
  yanitKaydet(oturum, 'Yazılı yanıt', true);
  assert.equal(oturum.kayitlar[0].sesli, false);
  assert.ok(oturum.kayitlar[0].geriBildirim.length);
  const records = [
    { soru, yanit: '<b>Metin</b>', puanlar: { aciklik: 1, kanit: 2, tutarlilik: 2, ozguven: 3 } },
    { soru, sesli: true, puanlar: { aciklik: 3, kanit: 2, tutarlilik: 2, ozguven: 3 } },
    { soru: { ...soru, kategori: 'Etik' } }
  ];
  const result = raporOlustur(records);
  assert.equal(result.kategorilerVePuanlar[0].ortalamalar.aciklik, 2);
  assert.equal(result.zayif[0].ortalama, 2.25);
  assert.equal(result.tekrar.length, 3);
  assert.match(markdownRapor(records), /\\<b\\>/u);
});
