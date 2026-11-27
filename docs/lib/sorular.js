export const alanlar = ['Mühendislik', 'Sağlık', 'Sosyal bilimler', 'Fen', 'Eğitim', 'Diğer'];
export const kategoriler = [
  'Amaç ve özgünlük', 'Literatür', 'Yöntem', 'Veri ve örneklem', 'Bulgular',
  'Geçerlik/güvenirlik', 'Sınırlılıklar', 'Etik', 'Katkı ve sonraki çalışmalar', 'Sunum/genel'
];
export const normalize = value => value.replace(/\r\n/g, '\n').normalize('NFC').toLocaleLowerCase('tr');
export const tokens = value => normalize(value).match(/[\p{L}\p{N}]+/gu) ?? [];
export const containsTerm = (value, term) => {
  const words = tokens(value);
  const parts = tokens(term);
  return parts.length > 0 && words.some((word, index) =>
    parts.every((part, offset) => {
      const candidate = words[index + offset];
      return candidate === part || (
        offset === parts.length - 1 && part.length >= 4 && candidate?.startsWith(part) &&
        /^(?:[ıiuüae]|[dt][ae]n?|[ny][ıiuüae]|y?l[ae]|[ıiuü]n|[ıiuü]n[ae]|[ıiuü]nd[ae]n?|l[ae]r(?:[ıiuü]|[dt][ae]n?)?|s[ıiuü](?:n[ıiuüae]|nd[ae]n?)?|l[ıiuü]|[ıiuü]m)$/u.test(candidate.slice(part.length))
      );
    })
  );
};

const methods = ['makine öğrenmesi', 'yarı yapılandırılmış görüşme', 'içerik analizi',
  'tematik analiz', 'regresyon', 'simülasyon', 'odak grup', 'anket', 'deney', 'görüşme'];

const rows = [
  [
    [1, 'Araştırma probleminizi tek cümlede nasıl tanımlarsınız?', 'problemi|araştırma', 'Bağlamı, çözmek istediğiniz problemi ve hedef grubu belirtin.'],
    [1, 'Çalışmanızın başarısını hangi ölçüte göre belirlediniz?', 'ölçüt|başarı', 'Başarı göstergesini ve hedefi somutlaştırın.'],
    [2, 'Çalışmanızın özgün yönünü mevcut yaklaşımlardan nasıl ayırırsınız?', 'özgün|katkı', 'Yakın bir yaklaşımı seçin ve somut farkı açıklayın.'],
    [2, 'Araştırma sorunuz değiştiyse hangi gerekçeyle değişti?', 'araştırma sorusu|gerekçe', 'İlk ve son soruyu karşılaştırıp değişikliğin nedenini belirtin.'],
    [3, 'Araştırma probleminiz için hangi varsayım vazgeçilmez?', 'varsayım|problem', 'Varsayımın bozulduğu bir durumda sonucun nasıl değişeceğini açıklayın.'],
    [3, 'Kapsamı daraltırken hangi alternatif amacı elediniz?', 'kapsam|amaç', 'Alternatif amacı ve seçim ölçütünüzü belirtin.']
  ],
  [
    [1, 'Çalışmanız hangi temel kavrama dayanıyor?', 'kavram|kuram', 'Kavramı kendi sözlerinizle tanımlayın ve tezle ilişkisini kurun.'],
    [1, 'Literatürde hangi boşluğa odaklandınız?', 'boşluk|literatür', 'Bilinenleri ve açık kalan soruyu somutlaştırın.'],
    [2, 'Kaynakları dahil etme ölçütleriniz nelerdi?', 'kaynak|ölçüt', 'Arama kapsamı ve eleme kararına birer örnek verin.'],
    [2, 'En yakın çalışma ile sonuçlarınız nerede ayrışıyor?', 'literatür|sonuç', 'Benzerlik ve farkı veri, bağlam veya yöntemle ilişkilendirin.'],
    [3, 'Karşıt bir kuramsal açıklama bulgunuzu nasıl yorumlardı?', 'kuram|bulgu', 'Karşıt açıklamayı doğru özetleyin ve sınanabilir farkı gösterin.'],
    [3, 'Yayın yanlılığı literatür değerlendirmenizi nasıl etkileyebilir?', 'yanlılık|yayın', 'Eksik kalabilecek çalışma türünü ve etkisini belirtin.']
  ],
  [
    [1, 'Çalışmanızda {yöntem} yaklaşımını neden seçtiniz?', '@yöntem|yöntem', 'Araştırma sorusu, seçim gerekçesi ve bir alternatif üzerinden açıklayın.'],
    [1, 'Yönteminizin adımlarını hangi sırayla uyguladınız?', 'yöntem|adım', 'En önemli adımları ve her birinin amacını sıralayın.'],
    [2, 'Deneyde kontrol grubunu nasıl belirlediniz?', 'deney|kontrol grubu', 'Grupların karşılaştırılabilirliğini ve müdahaleyi açıklayın.', [0,1,3,4], 'deney'],
    [2, 'Makine öğrenmesi modelinde veriyi eğitim ve test için nasıl böldünüz?', 'makine öğrenmesi|test|veri bölme', 'Bölme kuralını ve veri sızıntısını önleme adımını anlatın.', [0,1,3,4], 'makine öğrenmesi'],
    [3, 'Seçtiğiniz yöntem hangi durumda yanıltıcı sonuç verir?', 'yöntem|varsayım', 'Kritik varsayımı ve ihlalinin muhtemel etkisini açıklayın.'],
    [3, 'Nitel verileri kodlama kararlarınızı nasıl belgelediniz?', 'nitel|kodlama|tematik analiz', 'Kod kitabını, örnek kodu ve değişiklik kayıtlarını açıklayın.', [], 'nitel|tematik analiz|içerik analizi|görüşme']
  ],
  [
    [1, 'Verileriniz hangi kaynaktan geldi?', 'veri|kaynak', 'Kaynağı, toplama dönemini ve dahil etme koşulunu belirtin.'],
    [1, 'Anketi kimlere uyguladınız ve örneklemi nasıl seçtiniz?', 'anket|örneklem', 'Evreni, seçim yöntemini ve katılım sayısını açıklayın.', [], 'anket'],
    [2, 'Eksik verileri nasıl ele aldınız?', 'eksik veri|veri', 'Eksikliğin nedenini ve işlemin sonuçlara etkisini belirtin.'],
    [2, 'Örnekleminiz hangi grupları daha az temsil ediyor?', 'örneklem|temsil', 'Eksik temsil edilen grubu ve genelleme üzerindeki etkisini belirtin.'],
    [3, 'Nitel görüşmelerde doygunluğa ulaştığınızı nasıl değerlendirdiniz?', 'nitel|görüşme|doygunluk', 'Yeni temaların ne zaman azaldığını ve durma kararınızı açıklayın.', [], 'nitel|görüşme|odak grup'],
    [3, 'Veri miktarını veya örneklem büyüklüğünü nasıl gerekçelendirdiniz?', 'veri|örneklem|büyüklük', 'Ölçütü, kısıtları ve belirsizlikle ilişkisini açıklayın.']
  ],
  [
    [1, 'En önemli bulgunuz hangi araştırma sorusuna yanıt veriyor?', 'bulgu|araştırma sorusu', 'Bir bulguyu seçin ve doğrudan soruya bağlayın.'],
    [1, 'Beklemediğiniz bir sonuçla karşılaştınız mı?', 'sonuç|beklenti', 'Beklentiyi, gözlemi ve olası açıklamayı belirtin.'],
    [2, 'Hangi bulguyu tek bir tablo veya örnekle savunurdunuz?', 'bulgu|tablo|örnek', 'Bir kanıt seçin ve hangi iddiayı desteklediğini söyleyin.'],
    [2, 'Gözlediğiniz farkın uygulamadaki önemi nedir?', 'fark|uygulama', 'Farkın büyüklüğünü veya somut etkisini yorumlayın.'],
    [3, 'Bulgularınıza alternatif bir açıklama ne olabilir?', 'bulgu|açıklama', 'Makul bir alternatif ve onu sınayacak kanıtı belirtin.'],
    [3, 'Verileriniz hangi sonucu çıkarmaya izin veriyor?', 'veri|sonuç', 'Kanıtın kapsamını gösterin ve desteklenmeyen çıkarımı belirtin.']
  ],
  [
    [1, 'Ölçümünüzün hedeflediğiniz özelliği yakaladığını nasıl kontrol ettiniz?', 'ölçüm|geçerlik', 'Bir kontrolü ve sonucunu açıklayın.'],
    [1, 'Çalışmanızı tekrar eden biri hangi ayrıntılara ihtiyaç duyar?', 'tekrar|yöntem', 'Veri, işlem ve kararların nasıl belgelendiğini belirtin.'],
    [2, 'Anket ölçeğinizin güvenirliğini ve geçerliğini nasıl değerlendirdiniz?', 'anket|ölçek|güvenirlik', 'Ölçek kaynağını ve uyguladığınız kontrolü belirtin.', [], 'anket|ölçek'],
    [2, 'Sonuçlarınızın bir ölçüm hatasına duyarlılığını nasıl sınardınız?', 'ölçüm|duyarlılık', 'Makul bir hata senaryosu ve beklenen etkiyi anlatın.'],
    [3, 'Aşırı öğrenme riskini hangi karşılaştırmayla değerlendirdiniz?', 'aşırı öğrenme|makine öğrenmesi', 'Eğitim ve bağımsız değerlendirme performansını karşılaştırın.', [0,1,3,4], 'makine öğrenmesi|aşırı öğrenme'],
    [3, 'Yanlılık riskini azaltan en etkili kontrolünüz hangisiydi?', 'yanlılık|kontrol', 'Riskin kaynağını ve kontrolün kalan sınırını açıklayın.']
  ],
  [
    [1, 'Çalışmanızın en önemli sınırlılığı nedir?', 'sınırlılık|kısıt', 'Somut bir sınırlılık ve etkilediği sonucu belirtin.'],
    [1, 'Sonuçlarınızı hangi koşullara genelleyebilirsiniz?', 'genelleme|bağlam', 'Geçerli bağlamı ve kapsam dışındaki bir koşulu açıklayın.'],
    [2, 'Zaman veya kaynak kısıtı hangi kararı etkiledi?', 'kısıt|kaynak|zaman', 'Kararı ve olası etkisini gerekçelendirin.'],
    [2, 'Veri kaynağınızın sınırlarını nasıl ele aldınız?', 'veri|sınırlılık', 'Kaynağın eksiğini ve yorumunuzu nasıl sınırladığınızı anlatın.'],
    [3, 'Bir sınırlılığı gidermek için tasarımda neyi değiştirirdiniz?', 'sınırlılık|tasarım', 'Öncelikli sınırlılığı, değişikliği ve maliyetini belirtin.'],
    [3, 'Hangi varsayım ihlal edilirse yorumunuzu yeniden düşünürsünüz?', 'varsayım|sınırlılık', 'Varsayımı, ihlal örneğini ve yorumun nasıl değişeceğini belirtin.']
  ],
  [
    [1, 'Çalışmanızdaki en önemli etik risk nedir?', 'etik|risk', 'Etkilenen grubu ve riski azaltan önlemi belirtin.'],
    [1, 'Kullandığınız verilerin kullanım iznini nasıl değerlendirdiniz?', 'veri|izin|etik', 'Kaynağın koşullarını ve aldığınız kararı açıklayın.'],
    [2, 'Katılımcıların onamını nasıl aldınız veya onam gerekliliğini nasıl değerlendirdiniz?', 'onam|katılımcı', 'Bilgilendirme ve gönüllülük açısından süreci açıklayın.', [1,2,4]],
    [2, 'Kişisel verilerin açığa çıkma riskini nasıl yönettiniz?', 'kişisel veri|gizlilik', 'Toplama, erişim ve kimlikten arındırma kararlarını anlatın.'],
    [3, 'Çalışmanızın sonuçları farklı grupları eşitsiz biçimde etkileyebilir mi?', 'etik|eşitsizlik', 'Olası etkiyi, bir grubu ve değerlendirme yolunu açıklayın.'],
    [3, 'Beklenmedik bir çıkar çatışması ortaya çıksa ne yapardınız?', 'çıkar çatışması|etik', 'Bildirim, karar süreci ve şeffaflığı ele alın.']
  ],
  [
    [1, 'Çalışmanızdan kim, hangi amaç için yararlanabilir?', 'katkı|yarar', 'Bir kullanıcı grubu ve somut kullanım örneği verin.'],
    [1, 'Bu çalışmanın devamında hangi soruyu araştırırdınız?', 'sonraki|araştırma', 'Yeni soruyu mevcut bir bulgu veya sınırlılıkla ilişkilendirin.'],
    [2, 'Katkınızın işe yaradığını nasıl ölçerdiniz?', 'katkı|ölçüt', 'Bir ölçüt, karşılaştırma noktası ve veri kaynağı önerin.'],
    [2, 'Yaklaşımınızı başka bir bağlama uyarlamak için ne değişmeli?', 'uyarlama|bağlam', 'Yeni bağlamı ve gerekli değişikliği açıklayın.'],
    [3, 'Tek bir ek çalışma yapılabilse hangi belirsizliği önceliklendirirdiniz?', 'belirsizlik|öncelik', 'Belirsizliği, önemini ve sınama tasarımını belirtin.'],
    [3, 'Çalışmanız uygulamaya geçerse başarısızlık hangi koşulda ortaya çıkabilir?', 'uygulama|başarı', 'Gerçekçi bir koşul, erken işaret ve değerlendirme yolu belirtin.']
  ],
  [
    [1, 'Sunumunuzdan akılda kalmasını istediğiniz tek mesaj hangisi?', 'mesaj|sonuç', 'Bir mesaj seçin ve çalışmanızdan bir dayanak ekleyin.'],
    [1, 'Çalışmanızı alan dışından birine nasıl anlatırsınız?', 'amaç|çalışma', 'Jargonu azaltıp problem, yaklaşım ve sonucu özetleyin.'],
    [2, 'Sunumunuzdaki görsellerden hangisi bir iddiayı en iyi destekliyor?', 'görsel|kanıt', 'Görseli, iddiayı ve okunması gereken ilişkiyi belirtin.'],
    [2, 'Sunum süreniz yarıya inse hangi bölümü korurdunuz?', 'sunum|bölüm', 'Bölümü, ana mesajla ilişkisine göre gerekçelendirin.'],
    [3, 'Jürinin olası en güçlü itirazını nasıl ele alırsınız?', 'itiraz|kanıt', 'İtirazı açıkça ifade edin ve sınırlarıyla yanıtlayın.'],
    [3, 'Çalışmanızdaki en kritik karar değişse savunmanızın hangi kısmı değişirdi?', 'karar|yöntem|sonuç', 'Kararı seçin ve değişikliğin sonuç zincirini açıklayın.']
  ]
];

export const soruBankasi = rows.flatMap((group, category) =>
  group.map(([zorluk, soru, keywords, ipucu, fields, topic = ''], index) => ({
    id: `${category + 1}-${index + 1}`, kategori: kategoriler[category], zorluk,
    alanlar: fields?.length ? fields.map(field => alanlar[field]) : [...alanlar],
    soru, terimler: keywords.split('|'), ipucu, konular: topic ? topic.split('|') : []
  }))
);

export const soruSayisi = { 10: 5, 20: 8, 30: 10 };

function seededRandom(seed) {
  let state = 2166136261;
  for (const char of String(seed)) state = Math.imul(state ^ char.codePointAt(0), 16777619);
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function soruSec({ ozet, taslak = '', alan, tur, sure }, seed = ozet) {
  const random = seededRandom(seed);
  const context = `${ozet}\n${taslak}`;
  const method = methods.find(item => containsTerm(ozet, item));
  const difficulty = { 'Ödev sunumu': 1, 'Bitirme projesi': 2, 'Yüksek lisans': 2, Doktora: 3 }[tur] ?? 2;
  const ranked = soruBankasi.filter(item =>
    item.alanlar.includes(alan) && (!item.konular.length || item.konular.some(term => containsTerm(context, term)))
  ).map(item => {
    const terimler = item.terimler.flatMap(term => term === '@yöntem' ? (method ? [method] : []) : [term]);
    const contextual = terimler.reduce((score, term) =>
      score + (containsTerm(ozet, term) ? 4 : containsTerm(taslak, term) ? 2 : 0), 0);
    return {
      ...item, terimler,
      soru: item.soru.replace('{yöntem} yaklaşımını', method ? `“${method}” yaklaşımını` : 'bu yaklaşımı'),
      score: contextual + (item.konular.length ? 6 : 0) + (item.soru.includes('{yöntem}') && method ? 4 : 0)
        - Math.abs(item.zorluk - difficulty) + random() * 0.8
    };
  }).sort((a, b) => b.score - a.score);

  const count = soruSayisi[sure] ?? 5;
  const selected = [];
  const categoryCounts = new Map();
  while (selected.length < count && ranked.length) {
    const index = ranked.findIndex(item => (categoryCounts.get(item.kategori) ?? 0) < 2);
    if (index < 0) break;
    const [item] = ranked.splice(index, 1);
    selected.push(item);
    categoryCounts.set(item.kategori, (categoryCounts.get(item.kategori) ?? 0) + 1);
  }
  return selected;
}
