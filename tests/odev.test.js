import test from 'node:test';
import assert from 'node:assert/strict';
import { maxOdevBytes, odevCozumle, odevTuru } from '../docs/lib/odev.js';
import { oturumBaslat, sureBilgisi, yanitKaydet } from '../docs/lib/oturum.js';
import { markdownRapor, raporOlustur } from '../docs/lib/prova.js';

const homework = `Bu rapor kampüs yemekhanesindeki gıda atığını azaltmak için porsiyon tercihlerinin nasıl değiştiğini inceliyor. Çalışmanın amacı, mutfak ekibine gelecek haftanın hazırlık planını yaparken kullanabileceği basit ve anlaşılır bir ölçüm sunmaktır. Planı hazırlarken öğrencilerin yemek saatindeki yoğunluk değişimini ve farklı menülerin aynı gün içinde sunduğu seçenekleri de dikkate aldık.

Örneklem, incelemeye alınan katılımcılar kümesi olarak tanımlanır. Bu çalışmada katılım gönüllüydü ve kimlik bilgisi toplanmadı. Öğrencilere tabaklarını bırakmadan önce küçük porsiyon seçeneğini tercih edip etmediklerini sorduk. Yanıtların samimi olabilmesi için formda isim yerine yalnızca yemek tercihi ve servis hakkında kısa bir yorum alanı vardı.

Öğrencilerin %61 oranında küçük porsiyonu seçtiğini gözlemledik. İlk tartımı 14.30 saatinde yaptık ve atık miktarını 3,5 kilogram olarak kaydettik. Satın alma kayıtlarında 2.500 TL tutarında sebze harcaması yer aldı. Kayıtlar 12/05/2025 tarihinde kontrol edildi. Günlük tartım verilerini hesap çizelgesine geçirirken mutfak sorumlusunun menü değişikliklerine ilişkin açıklamasını da dosyaya ekledik.

Porsiyon değişikliğiyle davranış arasındaki bağı tartışırken bir saha çalışmasına başvurduk (Yılmaz, 2020). Benzer yemek hizmetlerine ilişkin ölçüm yöntemini başka bir araştırmadan aldık (Kaya vd., 2019). Tartım cihazının kullanma kılavuzunda ölçüme başlamadan önce boş kabın ağırlığının çıkarılması önerilir [3]. Demir’e göre menü çeşitliliği de öğrencinin porsiyon seçimini etkiler.

Gözlemler, büyük tabak alan öğrencilerin yan yemeklerini daha sık bıraktığını göstermektedir. Bu nedenle deneme haftasında mutfak çalışanlarına küçük porsiyon seçeneğini servis sırasında hatırlatmalarını öneriyoruz. Sonuç olarak yöntemin farklı menülerle yeniden denenmesi gerekir. Öğrencilerin sevdiği yemeklerin daha sık çıkması porsiyon tercihlerindeki değişimi açıklayabilir ve bu olasılığı eldeki kayıtlarla dışlayamıyoruz.

Ölçüm sonuçlarını karşılaştırırken “ortalama atık” ifadesini kullandık. Gıda Atığı Takibi (GAT) çizelgesinde servis günü ve menü türü yan yana kaydedildi. Aşağıdaki küçük işlev, aynı gün toplanan ölçümleri günlük ortalamaya dönüştürür. Değeri yorumlarken boş tabloları ayrıca işaretledik ve aynı mutfak çalışanının tutarlı biçimde tartım yapmasına dikkat ettik.

\`\`\`python
def ortalama(olcumler):
    return sum(olcumler) / len(olcumler)
\`\`\`

Ölçümden önce kabın kuru olmasını sağladık. Çalışmanın devamında farklı haftalarda aynı menüyle benzer tartımlar yapmak istiyoruz. Böylece mutfak ekibi hazırlık miktarına karar verirken tek bir haftanın olağan dışı koşullarına fazla ağırlık vermez. Öğrencilerin birbirinden etkilenip etkilenmediğini anlamak için servis sırasındaki gözlemler de ileride ayrı bir çizelgede değerlendirilebilir.`;

test('Türkçe ödev her kategoriden kısa ve birebir alıntılı soru üretir', () => {
  assert.ok(homework.trim().split(/\s+/u).length >= 300);
  const { sorular, kontrol, neden } = odevCozumle(homework, 10);
  assert.equal(neden, '');
  assert.deepEqual(new Set(sorular.map(q => q.kategori)), new Set(['Kod', 'Kaynak', 'Kavram', 'İddia ve sonuç', 'Sayı ve veri']));
  assert.ok(sorular.every(q => homework.includes(q.alinti) && q.alinti.length <= 160 && q.alinti === q.alinti.trim()));
  assert.match(sorular.find(q => q.kategori === 'Kod').alinti, /return sum/u);
  for (const number of ['%61', '2.500 TL', '14.30', '3,5', '12/05/2025']) assert.ok(kontrol.sayilar.includes(number), number);
  assert.deepEqual(kontrol.kaynaklar, ['(Yılmaz, 2020)', '(Kaya vd., 2019)', '[3]', 'Demir’e göre']);
  assert.deepEqual(kontrol.terimler, ['Örneklem', 'ortalama atık', 'GAT']);
});

const filler = 'Çalışmanın düzeni öğrencilerin ihtiyaçları dikkate alınarak hazırlandı. '.repeat(16);

test('aynı cümle yalnızca bir soruya kaynaklık eder, kısaltmalar cümleyi bölmez', () => {
  const text = 'Prof. Dr. Demir vb. araştırmacılar ör. 24 örnekle iddiayı desteklemektedir; bu nedenle sonuç geçerlidir (Kaya vd., 2019).';
  const { sorular, kontrol } = odevCozumle(filler + text, 10);
  assert.equal(sorular.length, 1);
  assert.deepEqual(kontrol.sayilar, ['24']);
  assert.deepEqual(kontrol.kaynaklar, ['(Kaya vd., 2019)']);
});

test('sıradan göre ifadeleri, numaralı listeler ve girintili düz yazı yanlış çapa üretmez', () => {
  const text = filler + '\n1. Bana göre değerlendirme duruma göre değişebilir.\n    Bu satır girintili bir düz yazıdır.';
  assert.deepEqual(odevCozumle(text).kontrol, { sayilar: [], kaynaklar: [], terimler: [] });
  assert.equal(odevCozumle(text).sorular.length, 0);
});

test('girintili kod ve bağımsız fonksiyonlar tanınır, kısaltmanın ilk kullanımı seçilir', () => {
  const text = filler + '\n    deger = 2\n    print(deger)\n\nfunction topla(a, b) { return a + b; }\nGıda Atığı Takibi (GAT) başladı. Gıda Atığı Takibi (GAT) devam etti.';
  const { sorular, kontrol } = odevCozumle(text, 10);
  assert.equal(sorular.filter(q => q.kategori === 'Kod').length, 2);
  assert.deepEqual(kontrol.terimler, ['GAT']);
});

test('denir ve yani kalıpları terim çıkarır; uzun sonuç alıntısı sınırda kalır', () => {
  const text = filler + 'Yemek israfına gıda atığı denir. Yani mutfak atığı. ' +
    'Bu nedenle ' + 'tartım kayıtları her gün aynı yöntemle tutulmalı ve saklanmalıdır '.repeat(8) + '.';
  const { sorular, kontrol } = odevCozumle(text);
  assert.deepEqual(kontrol.terimler, ['gıda atığı', 'mutfak atığı']);
  const claim = sorular.find(q => q.kategori === 'İddia ve sonuç');
  assert.ok(claim.alinti.length <= 160 && text.includes(claim.alinti));
});

test('kısa ve çapasız ödevlerde süreye uygun genel sorular kullanılır', () => {
  for (const odev of ['', 'Ödevde 3,5 kilogram gıda atığı ölçtük.', filler]) {
    const session = oturumBaslat({ tur: odevTuru, sure: '20', odev }, 0, 1);
    assert.equal(session.kayitlar.length, 8);
    assert.match(session.odevDurumu, /Genel ödev savunma/u);
    assert.ok(session.kayitlar.every(({ soru }) => !soru.alinti));
  }
});

test('ödev oturumunda 5/8/10 soru, süre, yazılı ve sesli yanıt, öz puan ve rapor çalışır', () => {
  for (const [sure, count] of [[10, 5], [20, 8], [30, 10]]) {
    const session = oturumBaslat({ tur: odevTuru, sure, odev: homework }, 1000, 1);
    assert.equal(session.kayitlar.length, count);
    assert.equal(new Set(session.kayitlar.map(({ soru }) => soru.id)).size, count);
    assert.equal(sureBilgisi(session, 1000).kalan, sure * 60);
    yanitKaydet(session, 'Ölçümleri toplayıp gözlem sayısına böldüm', false);
    session.kayitlar[0].puanlar = { aciklik: 4, kanit: 3, tutarlilik: 4, ozguven: 5 };
    session.index++;
    yanitKaydet(session, '', true);
    assert.equal(raporOlustur(session.kayitlar).kategorilerVePuanlar[0].kategori, 'Kod');
    const report = markdownRapor(session.kayitlar);
    assert.match(report, /^# Ödev sözlü kontrol provası/u);
    assert.match(report, /> def ortalama/u);
    assert.match(report, /Ölçümleri toplayıp gözlem sayısına böldüm/u);
    assert.match(report, /Sesli yanıt/u);
  }
});

test('100 KB sınırı UTF-8 baytlarıyla ölçülür ve kötü niyetli girdiler hızlıdır', () => {
  assert.match(odevCozumle('ş'.repeat(50001)).neden, /100 KB/u);
  for (const text of ['x'.repeat(maxOdevBytes), '('.repeat(maxOdevBytes),
    '-\n'.repeat(50000), '1.\n'.repeat(33333), ' '.repeat(99999) + 'a',
    '1.'.repeat(49998) + 'son.']) {
    odevCozumle(text);
    const start = performance.now();
    odevCozumle(text);
    assert.ok(performance.now() - start < 200, text.slice(0, 16));
  }
});

test('metin içi atıflar kaynak sayılır, atıf yılı sayı sorusu olmaz ve alıntılar bağlamı korur', () => {
  const dolgu = ' Bu paragraf yöntemi ve gözlemleri ayrıntılı biçimde anlatır, öğrencilerin yorumlarını da içerir.'.repeat(8);
  const metin = `Ankete 212 öğrenci katıldı ve katılımcıların %64'ü otobüsü, %21'i metroyu kullandı.${dolgu}
Erişilebilirlik, bir hizmete fiziksel ve ekonomik olarak ulaşabilme kolaylığı olarak tanımlanır.
Yılmaz ve Demir (2021) bu kavramı ulaşım yoksulluğu ile ilişkilendirmiştir. Kaya vd. (2019) ulaşım harcamasını inceledi.
Ortalama yolculuk süresi 42,5 dakika çıktı.`;
  const { sorular, kontrol } = odevCozumle(metin, 10);
  assert.deepEqual(kontrol.kaynaklar, ['Yılmaz ve Demir (2021)', 'Kaya vd. (2019)']);
  assert.ok(!kontrol.sayilar.includes('2021') && !kontrol.sayilar.includes('2019'));
  const bul = kategori => sorular.filter(soru => soru.kategori === kategori).map(soru => soru.alinti);
  assert.ok(bul('Sayı ve veri').includes("Ankete 212 öğrenci katıldı ve katılımcıların %64'ü otobüsü"));
  assert.ok(bul('Sayı ve veri').includes('Ortalama yolculuk süresi 42,5 dakika çıktı.'));
  assert.ok(bul('Kavram').includes('Erişilebilirlik, bir hizmete fiziksel ve ekonomik olarak ulaşabilme kolaylığı olarak tanımlanır.'));
  assert.ok(bul('Kaynak').includes('Yılmaz ve Demir (2021) bu kavramı ulaşım yoksulluğu ile ilişkilendirmiştir.'));
  for (const soru of sorular) assert.ok(metin.includes(soru.alinti) && soru.alinti.length <= 160, soru.alinti);
});
