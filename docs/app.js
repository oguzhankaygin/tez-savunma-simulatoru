import { sozArayuzu } from './soz-arayuz.js';
import { dosyaBagla } from './lib/metin-dosya.js';
import { maxOdevBytes, odevBoyutu, odevCozumle, odevTuru } from './lib/odev.js';
import { olcutler, raporOlustur, markdownRapor, puanYaz } from './lib/prova.js';
import { istemOlustur, claudeDogrula } from './lib/claude.js';
import { oturumBaslat, sureBilgisi, yanitKaydet } from './lib/oturum.js';
import { sunumArayuzu } from './sunum-arayuz.js';
import { sesArayuzu } from './ses-arayuz.js';

const byId = id => document.getElementById(id);
const storageKey = 'tez-savunma-simulatoru-veri-v1';
const fields = ['ozet', 'taslak', 'alan', 'tur', 'sure', 'odev'];
const selfKeys = ['aciklik', 'kanit', 'tutarlilik', 'ozguven'];
const optionalFields = ['canli-yanitlar', 'claude-json'];
const soz = sozArayuzu(save, istemAc, markdownIndir);
const sunum = sunumArayuzu(save);
const ses = sesArayuzu({ kayitAlindi: () => { byId('sesli').checked = true; clearAnswerValidity(); save(); } });
function kaydiBitir() {
  if (!ses.kayitDevam()) return ses.bekleyeniIptal();
  byId('sesli').checked = true;
  ses.durdur();
}
const form = byId('ayarlar');
dosyaBagla(byId('odev'), byId('odev-dosya'), byId('odev-dosya-durum'), maxOdevBytes);
let oturum = null;
let claude = null;
let reviewPrompt = false;
let timer = null;
let checklistTimer;
let checked = new Set();
const isHomework = () => byId('tur').value === odevTuru;

function create(tag, text, parent) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (parent) parent.append(element);
  return element;
}

function status(message) {
  byId('durum').textContent = message;
}

function inputData() {
  return Object.fromEntries(fields.map(key => [key, key === 'odev' ? byId(key).value : byId(key).value.trim()]));
}

function writtenRecords() {
  return (oturum?.kayitlar ?? []).filter(item => item.yanit?.trim());
}

function save() {
  if (!byId('sakla').checked) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify({
      input: inputData(), gunluk: soz.snapshot(), sunum: sunum.snapshot(), oturum, claude, reviewPrompt, checked: [...checked],
      draft: {
        yanit: byId('yanit').value, sesli: byId('sesli').checked,
        puanlar: Object.fromEntries(selfKeys.map(key => [key, byId('puan-' + key).value]))
      },
      optional: Object.fromEntries(optionalFields.map(key => [key, byId(key).value]))
    }));
  } catch {
    status('Tarayıcı verileri saklayamadı. Prova bu sayfada çalışmaya devam eder.');
  }
}

function removeSaved() {
  try {
    localStorage.removeItem(storageKey);
    return true;
  } catch {
    status('Tarayıcı saklanan kopyanın silinmesine izin vermedi.');
    return false;
  }
}

function active() {
  return Boolean(oturum && oturum.asama !== 'bitti');
}

function renderHomeworkFields() {
  const homework = isHomework();
  byId('odev-alani').hidden = !homework;
  byId('odev').setCustomValidity('');
  byId('ozet-alani').hidden = homework;
  byId('ozet').required = !homework;
  byId('ozet').setCustomValidity('');
  byId('canli').textContent = homework ? 'Hocam gibi sor' : 'Canlı jüri';
  byId('hazirlik').hidden = !homework;
  renderChecklist();
}

function renderChecklist() {
  clearTimeout(checklistTimer);
  const root = byId('hazirlik-listesi');
  const message = byId('hazirlik-durum');
  root.replaceChildren();
  message.textContent = '';
  if (!isHomework()) return;
  const text = byId('odev').value;
  if (!text.trim()) {
    message.textContent = 'Kontrol listesini oluşturmak için ödev metninizi yapıştırın.';
    return;
  }
  const { kontrol, neden } = odevCozumle(text);
  message.textContent = neden;
  const groups = {
    sayilar: ['Sayılar', 'Kaynağını veya hesabını not ettim'],
    kaynaklar: ['Kaynak gösterimleri', 'Kaynağın ne söylediğini not ettim'],
    terimler: ['Terimler', 'Kendi sözlerimle açıklayabiliyorum']
  };
  for (const [key, [title, action]] of Object.entries(groups)) {
    const group = create('fieldset', undefined, root);
    create('legend', title, group);
    if (!kontrol[key].length) create('p', 'Bulunamadı.', group);
    const items = create('div', undefined, group);
    const values = kontrol[key];
    let shown = 0;
    const showMore = create('button', 'Daha fazla göster', group);
    showMore.className = 'secondary';
    const addItems = () => {
      const next = values.slice(shown, shown + 30);
      for (const value of next) {
        const id = key + ':' + value;
        const label = create('label', undefined, items);
        label.className = 'check';
        const box = create('input', undefined, label);
        box.type = 'checkbox';
        box.checked = checked.has(id);
        create('span', `${value} — ${action}`, label);
        box.addEventListener('change', () => {
          if (box.checked) checked.add(id);
          else checked.delete(id);
          save();
        });
      }
      shown += next.length;
      showMore.hidden = shown >= values.length;
      showMore.textContent = `Daha fazla göster (${values.length - shown} öğe)`;
    };
    showMore.addEventListener('click', () => {
      const firstNew = shown;
      addItems();
      items.children[firstNew]?.firstElementChild.focus();
    });
    addItems();
  }
}

function renderControls() {
  const locked = active();
  byId('prova').hidden = !locked;
  const homeworkStatus = byId('odev-oturum-durum');
  homeworkStatus.textContent = locked ? (oturum.odevDurumu ?? '') : '';
  homeworkStatus.hidden = !homeworkStatus.textContent;
  for (const id of [...fields, 'ornek', 'baslat', 'odev-dosya']) byId(id).disabled = locked;
  byId('baslat').textContent = oturum?.asama === 'bitti' ? 'Yeni çevrimdışı prova başlat' : 'Çevrimdışı provayı başlat';
}

for (const key of selfKeys) {
  const field = create('div', undefined, byId('puanlar'));
  field.className = 'field';
  const label = create('label', olcutler[key], field);
  const select = create('select', undefined, field);
  select.id = 'puan-' + key;
  select.required = true;
  label.htmlFor = select.id;
  create('option', 'Puan seçin', select).value = '';
  for (let value = 1; value <= 5; value++) create('option', String(value), select);
}

function formatTime(total) {
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

function tick() {
  if (!active()) return;
  const { kalan, soruBasi } = sureBilgisi(oturum, Date.now());
  byId('sayac').textContent = `${formatTime(kalan)} kaldı`;
  byId('tempo').textContent = `Soru başına öneri: ${formatTime(soruBasi)}`;
  if (kalan === 0) finish('Prova süresi doldu.');
}

function badge(name, parent) {
  create('span', name, parent).className = 'badge';
}

function list(parent, values, ordered = false) {
  const items = create(ordered ? 'ol' : 'ul', undefined, parent);
  for (const value of values) create('li', value, items);
}

function renderQuestion(focus = true) {
  const record = oturum.kayitlar[oturum.index];
  byId('sira').textContent = `Soru ${oturum.index + 1} / ${oturum.kayitlar.length}`;
  byId('kategori').textContent = `${record.soru.kategori} · Zorluk ${record.soru.zorluk}/3`;
  byId('soru').textContent = record.soru.soru;
  byId('soru-alinti').textContent = record.soru.alinti ?? '';
  byId('soru-alinti').hidden = !record.soru.alinti;
  ses.soruyaGec(record.soru.soru, { otomatik: focus });
  byId('yanit').value = '';
  byId('yanit').setCustomValidity('');
  byId('sesli').checked = false;
  byId('yanit-form').hidden = false;
  byId('degerlendirme').hidden = true;
  if (focus) byId('soru').focus();
}

function renderEvaluation(focus = true) {
  const record = oturum.kayitlar[oturum.index];
  byId('yanit-form').hidden = true;
  byId('degerlendirme').hidden = false;
  byId('yanit-ozeti').textContent = record.sesli ? 'Sesli yanıt kaydedildi. Öz puanlarınızı kendi yanıtınıza göre verin.' : record.yanit;
  byId('ipucu-dugme').setAttribute('aria-expanded', 'false');
  byId('ipucu-dugme').textContent = 'İpucunu göster';
  byId('ipucu').hidden = true;
  byId('ipucu').textContent = record.soru.ipucu;
  const rules = byId('kural');
  rules.replaceChildren();
  if (!record.sesli) {
    badge('Kural', rules);
    if (record.geriBildirim.length) list(rules, record.geriBildirim.map(item => item.metin));
    else create('p', 'Bu yanıtta kural uyarısı bulunamadı.', rules);
  }
  byId('puan-form').reset();
  byId('ileri').textContent = oturum.index + 1 === oturum.kayitlar.length ? 'Raporu göster' : 'Sonraki soru';
  if (focus) byId('deger-baslik').focus();
}

function renderReport(focus = false) {
  const root = byId('rapor-icerik');
  root.replaceChildren();
  const finished = oturum?.asama === 'bitti';
  byId('rapor').hidden = !finished && !claude;
  if (finished) {
    const { kayitlar, neden } = oturum;
    const { kategorilerVePuanlar, zayif, tekrar } = raporOlustur(kayitlar);
    create('p', neden, root);
    create('h3', 'Kategori bazında öz değerlendirme', root);
    if (kategorilerVePuanlar.length) {
      list(root, kategorilerVePuanlar.map(item => `${item.kategori} · ${Object.entries(item.ortalamalar)
        .map(([key, value]) => `${olcutler[key]} ${puanYaz(value)}/5`).join(' · ')}`));
    } else {
      create('p', 'Puanlanmış soru yok.', root);
    }
    create('h3', 'Zayıf kategoriler', root);
    if (zayif.length) list(root, zayif.map(item => `${item.kategori} · ${puanYaz(item.ortalama)}/5`));
    else create('p', 'Ortalaması 3’ün altında olan puanlanmış kategori yok.', root);
    create('h3', 'Tekrar çalışılacak sorular', root);
    if (tekrar.length) list(root, tekrar.map(item => item.soru.soru));
    else create('p', 'Tekrar için işaretlenen soru yok.', root);
    create('h3', 'Oturum kaydı', root);
    for (const record of kayitlar) {
      const block = create('div', undefined, root);
      create('h4', record.soru.soru, block);
      if (record.soru.alinti) create('blockquote', record.soru.alinti, block).className = 'preserve';
      create('p', record.sesli ? 'Sesli yanıt' : record.yanit?.trim() ? record.yanit : 'Yanıtlanmadı.', block).className = 'preserve';
      if (record.geriBildirim?.length) {
        badge('Kural', block);
        list(block, record.geriBildirim.map(item => item.metin));
      }
    }
  }
  if (claude) {
    const { veri, atilan } = claude;
    create('h3', 'Jüri değerlendirmesi', root);
    badge('Claude', root);
    create('p', veri.genel, root).className = 'preserve';
    list(root, Object.entries(veri.olcutler).map(([key, value]) => `${olcutler[key]} ${value}/5`));
    create('p', `Alıntısı doğrulanamadığı için atlanan öğe: ${atilan}`, root);
    for (const item of veri.sorular) {
      create('h4', item.soru, root);
      create('blockquote', item.alinti, root).className = 'preserve';
      list(root, [`Güçlü yön — ${item.guclu}`, `Geliştirme — ${item.gelistir}`, `Takip sorusu — ${item.takip_sorusu}`]);
    }
    if (veri.calisma_plani.length) {
      create('h4', 'Çalışma planı', root);
      list(root, veri.calisma_plani, true);
    }
  }
  if (focus) byId('rapor-baslik').focus();
}

function finish(reason) {
  kaydiBitir();
  if (oturum.asama === 'yanit' && (byId('yanit').value.trim() || byId('sesli').checked)) {
    yanitKaydet(oturum, byId('yanit').value, byId('sesli').checked);
  }
  clearInterval(timer);
  oturum.asama = 'bitti';
  oturum.neden = reason;
  renderControls();
  renderReport(true);
  status(reason);
  save();
}

function startTimer() {
  clearInterval(timer);
  timer = setInterval(tick, 250);
  tick();
}

function validateInput() {
  const summary = byId('ozet');
  byId('odev').setCustomValidity(isHomework() && odevBoyutu(byId('odev').value) > maxOdevBytes ? 'Ödev metnini 100 KB veya altına indirin.' : '');
  summary.setCustomValidity(isHomework() || summary.value.trim() ? '' : 'Tez veya proje özetinizi yazın.');
  return form.reportValidity();
}

byId('ozet').addEventListener('input', () => byId('ozet').setCustomValidity(''));
byId('tur').addEventListener('change', renderHomeworkFields);
byId('odev').addEventListener('input', () => {
  byId('odev').setCustomValidity('');
  checked.clear();
  byId('hazirlik-listesi').replaceChildren();
  clearTimeout(checklistTimer);
  checklistTimer = setTimeout(renderChecklist, 200);
});
form.addEventListener('input', save);
form.addEventListener('submit', event => {
  event.preventDefault();
  if (active() || !validateInput()) return;
  const now = Date.now();
  oturum = oturumBaslat(inputData(), now, now);
  claude = null;
  reviewPrompt = false;
  for (const key of optionalFields) byId(key).value = '';
  byId('istem').value = '';
  byId('istem-alani').hidden = true;
  renderControls();
  renderReport();
  renderQuestion();
  startTimer();
  status('Prova başladı.');
  save();
});

byId('ornek').addEventListener('click', () => {
  byId('ozet').value = 'Bu kurgusal bitirme projesi, ortak bir çalışma alanındaki boş masa sayısını anonim sayaç verileriyle tahmin etmeyi amaçlar. Makine öğrenmesi modeli geçmiş saatlik ölçümlerle eğitildi. Veri kronolojik olarak eğitim ve test kümelerine ayrıldı. Test kümesinde ortalama mutlak hata 3,2 masaydı. Tek mekânda veri toplanması ve tatil haftalarının az olması sonuçların genellenmesini sınırlar.';
  byId('taslak').value = 'Problem ve amaç\nVeri toplama ve bölme\nModel ve karşılaştırma\nBulgular ve sınırlılıklar';
  byId('alan').value = 'Mühendislik';
  byId('tur').value = 'Bitirme projesi';
  byId('sure').value = '10';
  byId('ozet').setCustomValidity('');
  renderHomeworkFields();
  status('Kurgusal bitirme projesi örneği dolduruldu.');
  save();
});

const clearAnswerValidity = () => byId('yanit').setCustomValidity('');
byId('yanit').addEventListener('input', clearAnswerValidity);
byId('sesli').addEventListener('change', clearAnswerValidity);
byId('yanit-form').addEventListener('input', save);
byId('yanit-form').addEventListener('submit', event => {
  event.preventDefault();
  kaydiBitir();
  tick();
  if (!active()) return;
  const input = byId('yanit');
  if (!input.value.trim() && !byId('sesli').checked) {
    input.setCustomValidity('Bir yanıt yazın veya sesli yanıtladığınızı işaretleyin.');
    input.reportValidity();
    return;
  }
  yanitKaydet(oturum, input.value, byId('sesli').checked);
  renderEvaluation();
  save();
});

byId('ipucu-dugme').addEventListener('click', event => {
  const button = event.currentTarget;
  const hint = byId('ipucu');
  hint.hidden = !hint.hidden;
  button.setAttribute('aria-expanded', String(!hint.hidden));
  button.textContent = hint.hidden ? 'İpucunu göster' : 'İpucunu gizle';
});

function saveScores() {
  oturum.kayitlar[oturum.index].puanlar = Object.fromEntries(
    selfKeys.map(key => [key, Number(byId('puan-' + key).value)]));
}

byId('puan-form').addEventListener('input', save);
byId('puan-form').addEventListener('submit', event => {
  event.preventDefault();
  tick();
  if (!active()) return;
  saveScores();
  if (oturum.index + 1 === oturum.kayitlar.length) {
    finish('Tüm sorular tamamlandı.');
  } else {
    oturum.index++;
    oturum.asama = 'yanit';
    renderQuestion();
    save();
  }
});
byId('bitir').addEventListener('click', () => {
  tick();
  if (active()) finish('Prova erken bitirildi.');
});
byId('deger-bitir').addEventListener('click', () => {
  tick();
  if (!active() || !byId('puan-form').reportValidity()) return;
  saveScores();
  finish(oturum.index + 1 === oturum.kayitlar.length ? 'Tüm sorular tamamlandı.' : 'Prova erken bitirildi.');
});

async function openClaude(mode) {
  if (!validateInput()) return;
  const answers = writtenRecords();
  if (mode === 'degerlendir' && !answers.length) {
    status('Değerlendirme için önce en az bir yazılı prova yanıtını tamamlayın.');
    return;
  }
  const input = inputData();
  reviewPrompt = mode === 'degerlendir';
  const homeworkText = reviewPrompt ? oturum?.odev : isHomework() ? input.odev : undefined;
  if (homeworkText !== undefined) {
    input.tur = odevTuru;
    input.odev = homeworkText;
    delete input.ozet;
    delete input.taslak;
  } else {
    if (input.tur === odevTuru) delete input.tur;
    delete input.odev;
  }
  const prompt = istemOlustur(mode, input, answers);
  save();
  byId('istem-alani').hidden = false;
  return istemAc(prompt, byId('istem'), status);
}

let panoSurumu = 0;
async function istemAc(prompt, field, bildir) {
  const surum = ++panoSurumu;
  field.value = prompt;
  const guncel = () => surum === panoSurumu && field.value === prompt;
  try {
    await navigator.clipboard.writeText(prompt);
  } catch {
    if (!guncel()) return;
    field.focus();
    field.select();
    bildir('Otomatik kopyalama başarısız oldu. Seçili istemi kopyalayıp Claude’u açın.');
    return;
  }
  if (!guncel()) return;
  window.open('https://claude.ai/new', '_blank', 'noopener');
  bildir('İstem panoya kopyalandı. Claude sekmesi açılmadıysa hazır istemin altındaki bağlantıyı kullanın.');
}

byId('canli').addEventListener('click', () => openClaude('canli'));
byId('yorumlansin').addEventListener('click', () => openClaude('degerlendir'));

byId('claude-form').addEventListener('input', save);
byId('claude-form').addEventListener('submit', event => {
  event.preventDefault();
  const answers = writtenRecords().map(record => record.yanit);
  answers.push(...byId('canli-yanitlar').value.split(/\r?\n[ \t]*\r?\n/));
  const odev = reviewPrompt ? oturum?.odev : isHomework() ? byId('odev').value : '';
  const result = claudeDogrula(byId('claude-json').value, answers, odev);
  if (result.hata) {
    status(result.hata);
    return;
  }
  claude = result;
  renderReport(true);
  status(`Claude değerlendirmesi eklendi. ${result.atilan} geçersiz veya doğrulanamayan öğe atlandı.`);
  save();
});

byId('indir').addEventListener('click', () => {
  const records = oturum?.asama === 'bitti' ? oturum.kayitlar : [];
  markdownIndir(markdownRapor(records, claude, oturum?.neden), 'tez-savunma-raporu.md');
});

function markdownIndir(metin, ad) {
  const url = URL.createObjectURL(new Blob([metin], { type: 'text/markdown;charset=utf-8' }));
  const link = create('a', undefined, document.body);
  link.href = url;
  link.download = ad;
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
byId('yazdir').addEventListener('click', () => window.print());

byId('sakla').addEventListener('change', event => {
  if (event.target.checked) {
    status('Bu tarayıcıda saklama etkin.');
    save();
  } else if (removeSaved()) {
    status('Saklanan kopya silindi.');
  }
});

byId('sil').addEventListener('click', () => {
  const removed = removeSaved();
  soz.reset();
  sunum.reset();
  ses.sifirla();
  clearInterval(timer);
  oturum = null;
  claude = null;
  reviewPrompt = false;
  form.reset();
  checked.clear();
  renderHomeworkFields();
  byId('ozet').setCustomValidity('');
  for (const id of ['yanit-form', 'puan-form', 'claude-form']) byId(id).reset();
  byId('sakla').checked = false;
  const promptField = byId('istem');
  promptField.value = '';
  byId('istem-alani').hidden = true;
  byId('aktarim').open = false;
  renderControls();
  renderReport();
  for (const id of ['soru', 'soru-alinti', 'yanit-ozeti', 'ipucu']) byId(id).textContent = '';
  byId('kural').replaceChildren();
  if (removed) status('Prova verileri silindi.');
});

function restore() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return;
    const saved = JSON.parse(raw);
    for (const key of fields) byId(key).value = saved.input[key] ?? byId(key).value;
    checked = new Set(saved.checked ?? []);
    renderHomeworkFields();
    for (const key of optionalFields) byId(key).value = saved.optional?.[key] ?? '';
    byId('sakla').checked = true;
    soz.restore(saved.gunluk);
    sunum.restore(saved.sunum);
    oturum = saved.oturum;
    claude = saved.claude;
    reviewPrompt = Boolean(saved.reviewPrompt);
    renderControls();
    renderReport();
    if (!active()) return;
    renderQuestion(false);
    if (oturum.asama === 'puan') {
      renderEvaluation(false);
      for (const key of selfKeys) byId('puan-' + key).value = saved.draft?.puanlar?.[key] ?? '';
    } else {
      byId('yanit').value = saved.draft?.yanit ?? '';
      byId('sesli').checked = Boolean(saved.draft?.sesli);
    }
    startTimer();
  } catch {
    oturum = null;
    claude = null;
    renderControls();
    renderReport();
    status('Saklanan prova verileri okunamadı.');
  }
}

restore();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    if (!byId('durum').textContent) status('Çevrimdışı önbellek hazırlanamadı.');
  });
}
