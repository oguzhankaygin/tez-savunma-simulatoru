import test from 'node:test';
import assert from 'node:assert/strict';
import { gorevler, haftalik, gunlukOku, sozDogrula, sozIstemi } from '../docs/lib/soz-alma.js';

test('dört görev de özgün boşlukları korur, sayı ve iddia seçilir', () => {
  const not = 'Başlık\nDüzenli  tekrar öğrenmeyi destekler.\n%42';
  const liste = gorevler(not);
  assert.equal(liste.length, 4);
  for (const g of liste) assert.ok(!g.genel && g.alinti && not.includes(g.alinti) && g.takip.endsWith('?'));
  assert.equal(liste[0].alinti, '%42');
  assert.equal(liste[1].alinti, 'Düzenli  tekrar öğrenmeyi destekler.');
  assert.ok(gorevler('  \n').every(g => g.genel && g.alinti));
});

test('yerel pazartesi sınırı, ortalama, katılım ve yalnız tamamlanan basamaktan hedef', () => {
  const simdi = new Date(2026, 11, 20, 23);
  const tarih = +new Date(2026, 11, 14);
  const k = { tarih, tur: 'Bir soru sor', basamak: 1, sonuc: 'Söyledim', once: 7, sonra: 3, gercek: true };
  const liste = [k, { ...k, tarih: tarih - 1, basamak: 3 }, { ...k, sonuc: 'Yarım kaldı', basamak: 3, once: 1, gercek: false }];
  assert.deepEqual(haftalik(liste, simdi), { sayi: 2, degisim: -1, gercek: 1, hedef: 2 });
  assert.equal(haftalik([{ ...k, sonuc: 'Atladım' }], simdi).hedef, 1);
  assert.equal(haftalik([{ ...k, basamak: 3 }], simdi).hedef, 3);
  assert.equal(haftalik([], simdi).degisim, null);
  assert.deepEqual(gunlukOku([null, { ...k, sonra: 11 }, k]), [k]);
});

test('Claude istemi ve yanıtı, birebir alıntı ve biçim sınırları', () => {
  const not = 'İki  örnek';
  const istem = sozIstemi(not, 'Sınıf arkadaşı');
  assert.match(istem, /Sınıf arkadaşı/);
  assert.match(istem, /yavaşla/);
  const veri = { alinti: not, geriBildirim: 'Bir örnek daha ver.' };
  assert.deepEqual(sozDogrula('Yanıt\n```json\n' + JSON.stringify(veri) + '\n```', not), veri);
  for (const alinti of ['İki örnek', 'iki  örnek', '', 3]) {
    assert.equal(sozDogrula(JSON.stringify({ ...veri, alinti }), not), null);
  }
  assert.equal(sozDogrula('{"alinti":"İki","geriBildirim":null}', not), null);
  assert.equal(sozDogrula('bozuk', not), null);
});

test('uygulama günlüğü yalnız onayla saklar, geri yükler ve siler', async t => {
  const depo = new Map();
  const alanlar = new Map();
  class Alan extends EventTarget {
    value = '';
    selectedIndex = 0;
    children = [];
    get form() { return alan('soz-form'); }
    append(...items) { this.children.push(...items); }
    add(item) { this.append(item); }
    replaceChildren() { this.children = []; }
    setCustomValidity() {}
    removeAttribute() {}
    setAttribute() {}
    checked = false;
    focus() {}
    reset() { this.dispatchEvent(new Event('reset')); }
    tetikle(tur = 'click') { this.dispatchEvent(new Event(tur)); }
  }
  function alan(id) {
    if (!alanlar.has(id)) alanlar.set(id, new Alan());
    return alanlar.get(id);
  }
  let panoBitti, dosyaBitti;
  let acilan = 0, durdurulan = 0;
  class Kaydedici extends EventTarget {
    start() { throw new Error('Başlatılamadı'); }
  }
  const ortam = {
    MediaRecorder: Kaydedici,
    navigator: {
      clipboard: { writeText: () => new Promise(resolve => { panoBitti = resolve; }) },
      mediaDevices: { getUserMedia: async () => ({
        getTracks: () => [Object.assign(new EventTarget(), { stop() { durdurulan++; } })]
      }) }
    },
    document: { getElementById: alan, createElement: () => new Alan() },
    window: { open() { acilan++; }, MediaRecorder: Kaydedici }, Option: Alan, localStorage: {
      setItem: (k, v) => depo.set(k, v), getItem: k => depo.get(k), removeItem: k => depo.delete(k)
    }
  };
  for (const [k, v] of Object.entries(ortam)) {
    const eski = Object.getOwnPropertyDescriptor(globalThis, k);
    Object.defineProperty(globalThis, k, { value: v, configurable: true });
    t.after(() => eski ? Object.defineProperty(globalThis, k, eski) : delete globalThis[k]);
  }
  await import('../docs/app.js?ilk');
  alan('soz-dosya').files = [{ name: 'not.txt', size: 3,
    arrayBuffer: () => new Promise(resolve => { dosyaBitti = resolve; }) }];
  alan('soz-dosya').tetikle('change');
  alan('soz-baslat').tetikle();
  alan('soz-yanit').value = 'Yanıtım';
  dosyaBitti(new TextEncoder().encode('eski'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(alan('soz-yanit').value, 'Yanıtım');
  assert.equal(alan('soz-not').value, '');
  assert.equal(alan('soz-baslat').disabled, true);
  alan('soz-kayit-dugme').tetikle();
  await Promise.resolve();
  assert.equal(durdurulan, 1);
  alan('soz-kapat').tetikle();
  assert.equal(alan('soz-not').disabled, false);
  alan('soz-tur').selectedIndex = 2;
  alan('soz-baslat').tetikle();
  assert.doesNotMatch(alan('soz-yonerge').textContent, /30–60/);
  alan('soz-kapat').tetikle();
  alan('soz-basamak').selectedIndex = 2;
  alan('soz-not').value = 'gizli konu';
  alan('soz-baslat').tetikle();
  alan('soz-once').value = '4';
  alan('soz-sonra').value = '0';
  alan('soz-sonuc').value = 'Söyledim';
  alan('soz-form').tetikle('submit');
  assert.equal(alan('soz-gecmis').children.length, 0);
  alan('soz-takip').tetikle();
  assert.equal(alan('soz-soru').textContent, 'Bunu neden düşünüyorsun?');
  alan('soz-form').tetikle('submit');
  assert.equal(depo.size, 0);
  alan('sakla').checked = true;
  alan('sakla').tetikle('change');
  const katilim = alan('soz-gecmis').children[0].children[0].children[0];
  katilim.checked = true;
  katilim.tetikle('change');
  const ham = [...depo.values()][0];
  assert.ok(JSON.parse(ham).gunluk[0].gercekTarih);
  assert.equal(JSON.parse(ham).gunluk.length, 1);
  assert.ok(!ham.includes('gizli konu'));
  alanlar.clear();
  await import('../docs/app.js?ikinci');
  assert.equal(alan('soz-gecmis').children.length, 1);
  alan('sakla').checked = false;
  alan('sakla').tetikle('change');
  assert.equal(depo.size, 0);
  alan('sakla').checked = true;
  alan('sakla').tetikle('change');
  alan('soz-ac').tetikle();
  alan('sil').tetikle();
  panoBitti();
  await Promise.resolve();
  assert.equal(acilan, 0);
  assert.equal(alan('soz-pano').textContent, '');
  assert.equal(depo.size, 0);
  assert.equal(alan('soz-gecmis').children.length, 0);
});

test('uzun notta Unicode karakteri ve sayısal değer yarım okunmaz', () => {
  const not = 'İ'.repeat(159) + '🧑' + 'ş'.repeat(99000);
  for (const g of gorevler(not)) {
    assert.ok(g.alinti.isWellFormed() && not.includes(g.alinti));
  }
  assert.doesNotMatch(gorevler('7'.repeat(100000))[0].cumle, /7/);
  assert.match(gorevler('Fark −1.234,56')[0].cumle, /“−1\.234,56”/);
  assert.match(gorevler('Öğrenme')[0].cumle, /Öğrenme/);
  assert.equal(gorevler('İkinci Bölüm\u2028Isı artar.')[1].alinti, 'Isı artar.');
  const yanit = { alinti: ' İki ', geriBildirim: 'Örnek' };
  assert.deepEqual(sozDogrula(JSON.stringify(yanit), ' İki örnek'), yanit);
});

test('önceki haftanın provasına sonradan eklenen katılım kendi haftasında sayılır', () => {
  const simdi = new Date(2026, 11, 14, 12);
  const k = { tarih: +new Date(2026, 11, 13), gercekTarih: +simdi, gercek: true,
    tur: 'Bir soru sor', basamak: 1, sonuc: 'Söyledim', once: 6, sonra: 3 };
  assert.deepEqual(haftalik(gunlukOku([k]), simdi), { sayi: 0, degisim: null, gercek: 1, hedef: 1 });
  assert.equal(haftalik([k], new Date(k.tarih)).gercek, 0);
  assert.deepEqual(gunlukOku([{ ...k, gercekTarih: 'bozuk' }]), []);
});
