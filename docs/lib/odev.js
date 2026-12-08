export const maxOdevBytes = 100000;
export const odevTuru = 'Ödev sunumu';
export const odevBoyutu = metin => new TextEncoder().encode(metin).length;

const categories = ['Sayı ve veri', 'Kaynak', 'Kavram', 'İddia ve sonuç', 'Kod'];
const hints = [
  'Kaynağı, birimi ve hesabı not edin.',
  'Kaynağın savını ve kendi yorumunuzu ayrı ayrı not edin.',
  'Bir günlük hayat örneği hazırlayın.',
  'Bir kanıt ve bir karşı örnek hazırlayın.',
  'Örnek girdiyi ve ara değerleri not edin.'
];

const numberPattern = /%[ \t]*\d(?:\d|[.,:/-](?=\d))*(?![\p{L}\p{N}])|(?<![\p{L}\p{N}_%])\d(?:\d|[.,:/-](?=\d))*(?![\p{L}\p{N}_])(?:[ \t]*(?:%|TL\b|₺))?/gu;
const sourcePattern = /(?<![\p{L}\p{N}])\p{Lu}[\p{L}'’-]{1,34}(?:[ \t]+(?:ve|&)[ \t]+\p{Lu}[\p{L}'’-]{1,34}|[ \t]+(?:vd|et al)\.)?[ \t]*\(\d{4}[a-z]?\)|\([\p{L}][^()\r\n]{0,95},[ \t]*\d{4}[a-z]?\)|\[\d{1,4}\]|(?<!\p{L})(?:\p{Lu}[\p{L}'’.-]{0,34}(?:[ \t]+\p{Lu}[\p{L}'’.-]{0,34}){0,3})[’'](?:ya|ye|a|e)[ \t]+göre(?!\p{L})|(?<!\p{L})(?:araştırmaya|çalışmaya|rapora|kaynağa|verilere|ankete)[ \t]+göre(?!\p{L})/gu;
const abbreviation = /(?:^|[^\p{L}])(?:prof|doç|dr|vb|vd|vs|ör|bkz|örn|[a-zçğıöşü])$/u;
const termPattern = /(?<!\p{L})(?:olarak[ \t]+tanımlanır|denir|[Yy]ani)(?!\p{L})|\(([A-ZÇĞİÖŞÜ]{2,12})\)|[“"]([^“”"\r\n]{1,65})[”"]/gu;
const claimPattern = /(?<!\p{L})(?:[Bb]u nedenle|[Ss]onuç olarak|[Dd]olayısıyla|göstermektedir|kanıtlamaktadır)(?!\p{L})/gu;
const codePattern = /^(?:(?:async\s+)?(?:def|function)|class)\s+[$\p{L}_][$\p{L}\p{N}_]*[ \t]*(?:\(|:|\{|extends\b)/u;

function* passages(text) {
  let fenced = false;
  let code = '';
  let codeStart = -1;
  let offset = 0;
  for (const line of text.split('\n')) {
    const lineStart = offset;
    offset += line.length + 1;
    const trimmed = line.trim();
    if (trimmed.startsWith('```')) {
      if (code) yield { text: code.trim(), code: true };
      code = '';
      codeStart = -1;
      fenced = !fenced;
      continue;
    }
    const indented = /^(?: {4}|\t)/u.test(line);
    const signature = codePattern.test(trimmed);
    if (signature && !fenced && !indented && code) {
      yield { text: code.trim(), code: true };
      code = '';
    }
    if (fenced || signature || (indented && (code || /[=()[\]{}:;]|^(?:return|import|pass)\b/u.test(trimmed)))) {
      if (!code && trimmed) {
        codeStart = lineStart + line.indexOf(trimmed);
        code = text.slice(codeStart, Math.min(codeStart + 160, lineStart + line.length));
      } else if (code && code.length < 160 && trimmed) {
        code = text.slice(codeStart, Math.min(codeStart + 160, lineStart + line.length));
      }
      continue;
    }
    if (!trimmed) continue;
    if (code) yield { text: code.trim(), code: true };
    code = '';
    codeStart = -1;
    if (!/\p{L}/u.test(trimmed)) continue;
    let start = trimmed.match(/^(?:\d{1,4}[.)]|[-•])\s+/u)?.[0].length ?? 0;
    for (let i = start; i < trimmed.length; i++) {
      const char = trimmed[i];
      if (char !== '.' && char !== '!' && char !== '?') continue;
      if (i + 1 < trimmed.length && !/\s/u.test(trimmed[i + 1])) continue;
      if (char === '.' && abbreviation.test(trimmed.slice(Math.max(start, i - 6), i).toLocaleLowerCase('tr'))) continue;
      yield { text: trimmed.slice(start, i + 1).trim() };
      start = i + 1;
    }
    if (start < trimmed.length) yield { text: trimmed.slice(start).trim() };
  }
  if (code) yield { text: code.trim(), code: true };
}

// Bağlamı koruyan en kısa yan cümle: ondalık virgülü (42,5) ayırıcı sayılmaz; çok kısaysa tüm cümleye genişlet.
function clause(text, index, length) {
  const separator = /[;:]|,(?!\d)/gu;
  let start = 0;
  let end = text.length;
  for (const match of text.matchAll(separator)) {
    if (match.index < index) start = match.index + 1;
    else if (match.index >= index + length) { end = match.index; break; }
  }
  let piece = text.slice(start, end).trim();
  if (piece.length < 24) piece = text.trim();
  if (piece.length <= 160) return piece;
  const from = Math.max(0, Math.min(index - 60, text.length - 160));
  return text.slice(from, from + 160).trim();
}

function excerpt(text, index, length) {
  const before = text.slice(Math.max(0, index - 80), index);
  const after = text.slice(index + length, index + 160);
  const boundary = Math.max(before.lastIndexOf(';'), before.lastIndexOf(':'));
  const end = after.search(/[;:]/u);
  const start = index - before.length + boundary + 1;
  return text.slice(start, Math.min(start + 160, end < 0 ? text.length : index + length + end)).trim();
}

function definition(text, match) {
  if (match[1] || match[2]) return (match[1] ?? match[2]).trim();
  if (match[0].toLocaleLowerCase('tr') === 'yani') return text.slice(match.index + match[0].length, match.index + 70)
    .match(/^\s*[,;:]?\s*([\p{L}-]+(?:[ \t]+[\p{L}-]+){0,2})/u)?.[1];
  if (match[0] === 'denir') {
    const before = text.slice(Math.max(0, match.index - 72), match.index).trim();
    const words = before.match(/[\p{L}-]+(?:[ \t]+[\p{L}-]+){0,2}$/u)?.[0];
    return words?.replace(/^\p{L}{3,}(?:ına|ine|una|üne)[ \t]+/u, '');
  }
  return text.slice(0, Math.min(match.index, 72))
    .match(/^([\p{L}-]+(?:[ \t]+[\p{L}-]+){0,2})/u)?.[1];
}

export function odevCozumle(metin, count = 5) {
  const sets = { sayilar: new Set(), kaynaklar: new Set(), terimler: new Set() };
  const buckets = categories.map(() => []);
  let id = 0;
  const tooLong = metin.length > maxOdevBytes || odevBoyutu(metin) > maxOdevBytes;
  const tooShort = !tooLong && (metin.match(/\p{L}+[\p{L}\p{N}]*/gu) ?? []).length < 80;
  const seenTerms = new Set();
  const add = (category, alinti, soru, terimler = []) => {
    if (tooShort || buckets[category].length >= count || !alinti) return;
    buckets[category].push({ id: `odev-${id}`, kategori: categories[category], zorluk: 1,
      alinti, soru, terimler, ipucu: `Hazırlık: ${hints[category]} Yanıtınızı kendi sözlerinizle 2–3 cümlede kurun.` });
  };
  if (!tooLong) for (const { text, code } of passages(metin)) {
    id++;
    if (code) {
      add(4, text.slice(0, 160).trim(), 'Bu kod parçası satır satır ne yapıyor? Küçük bir örnek girdide ne döndürür, hangi girdide hata verir?');
      continue;
    }
    const sources = [...text.matchAll(sourcePattern)];
    if (sources.length) add(1, clause(text, sources[0].index, sources[0][0].length), 'Bu kaynağı neden seçtiniz? Kaynak ne söylüyor ve sizin görüşünüzden nasıl ayrılıyor?');
    for (const match of sources) sets.kaynaklar.add(match[0]);
    let sourceIndex = 0;
    let numberAdded = false;
    for (const match of text.matchAll(numberPattern)) {
      while (sourceIndex < sources.length && sources[sourceIndex].index + sources[sourceIndex][0].length <= match.index) sourceIndex++;
      if (sources[sourceIndex]?.index <= match.index) continue;
      sets.sayilar.add(match[0]);
      if (numberAdded) continue;
      const quote = match[0].slice(0, 160).trim();
      add(0, clause(text, match.index, match[0].length), `“${quote}” bilgisi nereden geliyor? Nasıl hesapladınız veya doğruladınız?`);
      numberAdded = true;
    }
    let termAdded = false;
    for (const match of text.matchAll(termPattern)) {
      const term = definition(text, match);
      if (!term) continue;
      const key = term.toLocaleLowerCase('tr');
      if (seenTerms.has(key)) continue;
      seenTerms.add(key);
      sets.terimler.add(term);
      // Tanım cümlesi terimi virgülle ayırabilir ("X, ... olarak tanımlanır"): kısa tanımda tüm cümleyi göster.
      const whole = !match[1] && !match[2] && text.length <= 160;
      if (!termAdded) add(2, whole ? text : clause(text, match.index, match[0].length),
        `“${term}” kavramını kendi sözlerinizle ve bir örnekle nasıl açıklarsınız?`, [term]);
      termAdded = true;
    }
    const claim = text.matchAll(claimPattern).next().value;
    if (claim) add(3, excerpt(text, claim.index, claim[0].length),
      'Bu sonuca hangi kanıtla ulaştınız? Hangi durumda yanlış olur?');
  }

  const sorular = [];
  const used = new Set();
  while (sorular.length < count) {
    const previous = sorular.length;
    // Prefer a category with fewer eligible passages when categories share a sentence.
    const round = [4, 1, 2, 3, 0].map(category => ({
      category, available: buckets[category].filter(question => !used.has(question.id))
    })).sort((a, b) => a.available.length - b.available.length);
    const selected = new Map();
    for (const { category, available } of round) {
      const question = available.find(item => !used.has(item.id));
      if (!question) continue;
      selected.set(category, question);
      used.add(question.id);
      if (sorular.length + selected.size === count) break;
    }
    for (const category of [4, 1, 2, 3, 0]) {
      if (selected.has(category)) sorular.push(selected.get(category));
    }
    if (sorular.length === previous) break;
  }
  const neden = tooLong ? 'Ödev metni 100 KB sınırını aşıyor.' :
    tooShort ? 'Ödev metni 80 sözcükten kısa veya boş.' : !sorular.length ? 'Ödev metninde soru çıkarılabilecek bir ifade bulunamadı.' : '';
  return { sorular, neden, kontrol: Object.fromEntries(Object.entries(sets).map(([key, values]) => [key, [...values]])) };
}

const generalQuestions = [
  'Ödevinizin ana sorusunu ve ulaştığınız yanıtı nasıl özetlersiniz?',
  'Ödevdeki en önemli kararınızı nasıl gerekçelendirirsiniz?',
  'Ana iddianız için hangi kanıtı gösterirsiniz?',
  'Ödevinizdeki temel kavramı bir örnekle nasıl anlatırsınız?',
  'Hangi koşulda vardığınız sonuç değişebilir?',
  'Çalışmanızın adımlarını hangi sırayla uyguladınız?',
  'Hangi kaynağı seçerdiniz ve bu kaynak çalışmanıza ne kattı?',
  'Ödevinizde hangi alternatif yaklaşımı değerlendirdiniz?',
  'Bir sınıf arkadaşınız ödevinizi tekrarlamak istese neyi bilmesi gerekir?',
  'Ödevinizi yeniden yapsaydınız hangi adımı değiştirirdiniz?'
];

export const genelOdevSorulari = count => generalQuestions.slice(0, count).map((soru, index) => ({
  id: `odev-genel-${index}`, kategori: 'Genel ödev savunması', zorluk: 1, soru, terimler: [],
  ipucu: 'Hazırlık: Ödevinizden bir örnek seçip kendi sözlerinizle 2–3 cümle kurun.'
}));
