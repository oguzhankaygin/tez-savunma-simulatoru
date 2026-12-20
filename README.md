# Sözlü Tez Savunma Simülatörü

Bitirme projesi, tez savunması ve sözlü sunumlara hazırlanan öğrenciler için kendi çalışmalarını gerekçelendirme ve jüri sorularını yanıtlama provası.

[Tarayıcıda kullan](https://oguzhankaygin.github.io/tez-savunma-simulatoru/)

Telefonda tarayıcı menüsündeki **Ana ekrana ekle** (iPhone’da Paylaş → Ana Ekrana Ekle) seçeneğiyle uygulama gibi açabilirsiniz; bir kez açıldıktan sonra internetsiz de çalışır.

## Kullanım

1. **Çevrimdışı prova.** Özeti girin, alanı, savunma türünü ve süreyi seçin. 10 dakikada 5, 20 dakikada 8 veya 30 dakikada 10 soru ile prova yapın. Süre oturumun tamamı için işler. Yazılı veya sesli yanıtın ardından ipucuna bakabilir ve dört ölçüte göre kendi puanınızı verebilirsiniz. Son raporu Markdown olarak indirin veya yazdırın. **Soruyu sesli oku** jüri sorusunu cihazın Türkçe sesiyle okur; **Soruları otomatik oku** ile her yeni soru kendiliğinden okunur. **Yanıtımı kaydet** sözlü yanıtınızı (en çok 5 dakika) kaydeder; kaydı öz değerlendirme sırasında dinleyebilirsiniz. Kayıt yalnızca açık sayfanın belleğinde tutulur, hiçbir yere gönderilmez, saklanmaz ve sonraki soruya geçince silinir. Okuma ve kayıt internet veya hesap gerektirmez; ses kalitesi cihazdaki seslere bağlıdır.
2. **Claude’da aç.** Canlı jüri istemi, Claude’da tek tek soru soran üç üyeli bir jüri canlandırır. Yanıtlarımı değerlendir istemi, çevrimdışı provada tamamlanan yazılı yanıtları içerir. Panoya alınan istemi açılan Claude sekmesine kendiniz yapıştırın. Tarayıcı kopyalamaya izin vermezse hazırlanmış istemi sayfadan seçip kopyalayabilirsiniz.
3. **Claude’un yanıtını yapıştır.** Claude’un verdiği değerlendirme JSON’unu içe aktarın. Canlı jüri yaptıysanız kendi yazılı yanıtlarınızı da ayrı alana ekleyin. Alıntısı doğrulanamayan soru ayrıntıları elenir ve raporda elenen öğe sayısı gösterilir.

## Derste söz alma provası

1. Ders notunuzu veya slayt metnini yapıştırın ya da **Dosyadan aç** ile seçin. Boş bırakırsanız temsilî bir ders örneği kullanılır.
2. Soru sorma, kibarca itiraz etme, fikrinizi savunma veya anlamadığınızı söyleme görevlerinden birini seçip **Görevi göster** düğmesine basın. İlk basamakta örnek cümleyi okuyun, ikincide kendi sözlerinizle anlatın. Üçüncüde **Takip sorusuna geç** ile kısa bir soruyu da yanıtlayın. Otomatik okuma için cihazda yerel Türkçe ses gerekir.
3. Kaygınızı önce ve sonra 0–10 arasında işaretleyin. İsterseniz 10 saniye hazırlanın. Sesli söyleyebilir, kaydedebilir veya yazabilirsiniz. Yeni ses kaydı öncekinin yerini alır. Tur bitince yazılı yanıtlar ve ses kaydı silinir. Notu veya görevi değiştirmek için önce turu bitirin. **Atladım** seçerek turu günlüğe ekleyebilir veya kaydetmeden geçebilirsiniz.
4. Gerçek derste söz aldığınızı o turun kaydında, sonradan da **Geçmiş provalar** altında işaretleyebilirsiniz. Her katılım için tek kayıt işaretleyin. Katılım, işaretlediğiniz haftada sayılır. Haftalık özet yerel saatle pazartesiden beri günlüğe eklenen tüm turları sayar. Kaygı değişimi son puandan ilk puan çıkarılarak hesaplanır. Hedef, o hafta “Söyledim” seçilen en yüksek basamağın bir üstüdür. İlk hedef 1, en yüksek hedef 3’tür.
5. Günlüğü Markdown olarak indirebilirsiniz. Bu modda yalnız günlük kayıtları **Verilerimi bu tarayıcıda sakla** onayıyla saklanır. **Verilerimi sil** ile temizlenir. Ders notu, yanıtlar ve ses kaydı kalıcı olarak saklanmaz.
6. İsterseniz hoca veya sınıf arkadaşı rolünü seçip **Claude’da aç** ile hazırlanan istemi Claude’a yapıştırın. İstem ders notunu içerir. Dönen JSON’u aynı bölüme yapıştırıp doğrulayın. Alıntı notla birebir eşleşmelidir. Geri bildirimin doğruluğu denetlenmez.

## Sunum metni provası

1. **Konuşma metni** alanına metninizi yapıştırın, hedef dakikayı ve türü seçin. Ders, tez veya bitirme sunumu ile burs ya da staj mülakatı için kısa tanıtım metinlerini çözümleyebilirsiniz.
2. Metni boş satırlarla ya da `Slayt 3`, `--- Başlık`, `# Başlık` ve `[slayt]` gibi satır başı işaretleriyle bölümleyin. Slayt metnini kullanıyorsanız ayrı alana, konuşmanızın bölüm sırasına göre yapıştırın.
3. **Sunumu çözümle** ile bölüm sürelerini, yapı kontrol listesini, kısa anlaşılırlık notlarını ve 1–4 arası rubrik puanlarını görün. Tahmin dakikada 130 kelimeye dayanır. Hedefin %10 altı ile %10 üstü arasındaki süre uygun sayılır.
4. **Sesli prova** için **Başlat** düğmesine basın. Geçişlerde **Sonraki bölüm**, sunum bittiğinde **Bitir** düğmesini kullanın. Rapor gerçek süreleri tahminle karşılaştırır. Kronometre sayfadan ayrıldığınızda zaman saymaya devam eder ve saklama açıksa yeniden yüklemede kaldığı yerden sürer.
5. Raporu **Markdown indir** ile kaydedin veya **Yazdır** ile yazdırın. İsteğe bağlı olarak **Claude’da aç** ile istemi hazırlayın ve kendi Claude hesabınıza yapıştırın. Yanıtı sunum kartına geri yapıştırıp bölüm önerilerini, dinleyici sorularını ve alternatif açılışı görün.

Süre tahmini duraklamaları, soruları ve slayt geçişlerini hesaba katmaz. Yapı ve anlaşılırlık kuralları belirli Türkçe ifadelere dayanır. Slaytı okuma riski, slayttaki farklı kelimelerin en az %60’ının karşılık gelen konuşma bölümünde geçmesiyle işaretlenir. Slayt metni yoksa slayt sadeliği puanında bu durum belirtilir. Sesli prova yalnızca süreyi ölçer. Sunum verileri **Verilerimi bu tarayıcıda sakla** açıkken saklanır ve **Verilerimi sil** ile temizlenir.

## Ödev sözlü kontrol provası

1. **Savunma türü** olarak **Ödev sunumu** seçin. En fazla 100 KB ödev veya rapor metni yapıştırın ve süreyi seçin.
2. **Hazırlık kontrol listesinde** sayıların kaynaklarını veya hesaplarını, atıfların ne söylediğini ve terimleri kendi sözlerinizle açıklayıp açıklayamadığınızı işaretleyin.
3. **Çevrimdışı provayı başlat** ile 5, 8 veya 10 soru yanıtlayın. Sorular sayı, kaynak, kavram, iddia ve kod parçalarına dayanabilir. Metin boşsa, 80 sözcükten kısaysa veya yeterli çapa bulunamazsa prova genel ödev savunma sorularıyla tamamlanır. Yazılı veya sesli yanıt verip kendinizi puanlayın. Rapor soru, varsa alıntı ve yanıtı içerir.
4. İsterseniz **Hocam gibi sor** istemini Claude’a yapıştırın. Claude tek tek soru sorar, yanıtınızı bekler ve isterseniz sonunda değerlendirme JSON’u verir. JSON’u **Claude’un yanıtını yapıştır** bölümünde doğrulatın.

Ödev metni ve kontrol işaretleri yalnızca **Verilerimi bu tarayıcıda sakla** açıksa kalıcı olarak saklanır. **Verilerimi sil** metni ve işaretleri de temizler. Claude’a yapıştırdığınız istem ödev metnini içerir.

Sorular metindeki belirli kalıplarla seçilir. Prova, hocanızın sorabileceği her soruyu kapsamaz. Bir bulgunun doğruluğunu veya bir kaynağın güvenilirliğini kontrol etmez.

## Dosyadan açma

**Ödev metnim**, **Ders notu veya slayt metni** veya **Konuşma metni** alanının altındaki **Dosyadan aç** ile PDF, Word (.docx), UTF-8 metin (.txt) veya Markdown (.md) dosyası seçin. Alan doluysa uygulama metni değiştirmeden önce onay ister.

- Dosya en fazla 15 MB olabilir. PDF’nin ilk 80 sayfasındaki seçilebilir metin okunur. Taranmış görüntüler için OCR yapılmaz.
- Her alan en fazla 100.000 karakter alır. Ödev metninde ayrıca 100.000 baytlık UTF-8 sınırı vardır. Metin kısaltılırsa veya sayfa atlanırsa alanın altında bilgi verilir.
- Dosya cihazınızda okunur ve sunucuya gönderilmez. Dosyanın kendisi saklanmaz. Söz alma provası dışında **Verilerimi bu tarayıcıda sakla** açıksa aktarılan metin diğer form verileriyle birlikte localStorage’a yazılır.
- PDF.js 4.10.38 uygulamayla birlikte dağıtılır ([Apache-2.0 lisansı](docs/lib/vendor/pdfjs-LICENSE)). PDF okuyucuyu çevrimdışı kullanmak için ilk PDF’yi service worker kurulduktan sonra internete bağlıyken açın. Okuyucu dosyaları bu sırada önbelleğe alınır.

## Gizlilik

Prova için uygulama sunucusu veya API anahtarı gerekmez. Mikrofon yalnızca **Yanıtımı kaydet** düğmesine bastığınızda, tarayıcının izniyle açılır ve kayıt bitince kapanır. Prova verileri tarayıcıda işlenir. Saklama kutusu açıkken bu tarayıcının localStorage alanına yazılır. Kutuyu kaldırmak kalıcı kopyayı siler. **Verilerimi sil** düğmesi açık sayfadaki prova verilerini ve saklanan kopyayı siler. Daha önce panoya kopyaladığınız veya Claude’a yapıştırdığınız metinleri ilgili yerde ayrıca temizleyebilirsiniz. Claude’a yapıştırdığınız içerik Claude’a gönderilir.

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

- İsteğe bağlı: "Derste söz alma provası" görev metinlerini, takip sorularının tonunu ve destek notunu bir psikolojik danışman (PDR) gözden geçirebilir. Mod tanı koymaz, terapi yerine geçmez.
