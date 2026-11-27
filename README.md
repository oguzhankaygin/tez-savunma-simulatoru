# Sözlü Tez Savunma Simülatörü

Bitirme projesi, tez savunması ve sözlü sunumlara hazırlanan öğrenciler için kendi çalışmalarını gerekçelendirme ve jüri sorularını yanıtlama provası.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/tez-savunma-simulatoru/)

Telefonda tarayıcı menüsündeki **Ana ekrana ekle** (iPhone’da Paylaş → Ana Ekrana Ekle) seçeneğiyle uygulama gibi açabilirsiniz; bir kez açıldıktan sonra internetsiz de çalışır.

## Kullanım

1. **Çevrimdışı prova.** Özeti girin, alanı, savunma türünü ve süreyi seçin. 10 dakikada 5, 20 dakikada 8 veya 30 dakikada 10 soru ile prova yapın. Süre oturumun tamamı için işler. Yazılı veya sesli yanıtın ardından ipucuna bakabilir ve dört ölçüte göre kendi puanınızı verebilirsiniz. Son raporu Markdown olarak indirin veya yazdırın.
2. **Claude’da aç.** Canlı jüri istemi, Claude’da tek tek soru soran üç üyeli bir jüri canlandırır. Yanıtlarımı değerlendir istemi, çevrimdışı provada tamamlanan yazılı yanıtları içerir. Panoya alınan istemi açılan Claude sekmesine kendiniz yapıştırın. Tarayıcı kopyalamaya izin vermezse hazırlanmış istemi sayfadan seçip kopyalayabilirsiniz.
3. **Claude’un yanıtını yapıştır.** Claude’un verdiği değerlendirme JSON’unu içe aktarın. Canlı jüri yaptıysanız kendi yazılı yanıtlarınızı da ayrı alana ekleyin. Alıntısı birebir doğrulanamayan soru ayrıntıları elenir ve raporda elenen öğe sayısı gösterilir.

## Gizlilik

Sunucu, API anahtarı ve harici kütüphane gerekmez. Prova verileri tarayıcıda işlenir. Saklama kutusu açıkken bu tarayıcının localStorage alanına yazılır. Kutuyu kaldırmak kalıcı kopyayı siler. **Verilerimi sil** düğmesi açık sayfadaki prova verilerini ve saklanan kopyayı siler. Daha önce panoya kopyaladığınız veya Claude’a yapıştırdığınız metinleri ilgili yerde ayrıca temizleyebilirsiniz. Claude’a yapıştırdığınız içerik Claude’a gönderilir.

## Yerel çalıştırma

```sh
python3 -m http.server -d docs
```

Tarayıcıda localhost:8000 adresini açın. GitHub Pages kaynak klasörü `docs/` olmalıdır.

## Test

```sh
npm test
for file in docs/*.js docs/lib/*.js; do node --check "$file" || exit; done
```

Testler Node.js 22 ile çalışır.

## Sınırlamalar

- Soru seçimi anahtar sözcüklere dayanır. Özette yöntem açıkça belirtilmişse soru buna göre uyarlanabilir.
- Kural uyarıları metinsel işaretlerden oluşur. Örneğin bir sayı bulunması, verinin iddiayı desteklediğini göstermez. Sesli yanıtlar kaydedilmez ve bunlara metin kuralları uygulanmaz.
- Claude kullanımı internet bağlantısı ve Claude hesabı gerektirir. Alıntı doğrulaması, değerlendirmedeki iddiaların doğruluğunu veya puanların isabetini ölçmez.
- Çevrimdışı kullanım için ilk ziyaret sırasında service worker kurulumu ve önbelleğe alma işlemi tamamlanmalıdır.

## Gerekli bilgiler

Yok.
