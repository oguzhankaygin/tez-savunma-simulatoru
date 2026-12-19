import { dosyaBagla } from './lib/metin-dosya.js';
import { cumleOrtalamasi, rubrik, sunumCozumle, sunumIstemi, sunumMarkdown, sunumYaniti, sureMetni } from './lib/sunum.js';

export function sunumArayuzu(kaydet) {
  const el = id => document.getElementById('sunum-' + id);
  const form = el('form');
  dosyaBagla(el('metin'), el('metin-dosya'), el('metin-dosya-durum'), undefined, { sayfaAyir: true });
  const fields = ['metin', 'slayt', 'hedef', 'tur', 'dinleyici', 'claude'];
  let analysis;
  let scores;
  let feedback;
  let times = [];
  let started = null;
  let interval;

  function add(parent, tag, text) {
    const child = document.createElement(tag);
    child.textContent = text ?? '';
    parent.append(child);
    return child;
  }

  function list(parent, title, items, empty) {
    add(parent, 'h4', title);
    if (!items.length) {
      add(parent, 'p', empty);
      return;
    }
    const ul = add(parent, 'ul');
    for (const item of items) add(ul, 'li', item);
  }

  function table(parent, headers, rows) {
    const table = add(parent, 'table');
    const head = add(add(table, 'thead'), 'tr');
    for (const header of headers) add(head, 'th', header).scope = 'col';
    const body = add(table, 'tbody');
    for (const row of rows) {
      const tr = add(body, 'tr');
      row.forEach((value, i) => {
        if (i === 0) add(tr, 'th', value).scope = 'row';
        else add(tr, 'td', value);
      });
    }
  }

  const status = message => { el('durum').textContent = message; };
  const claudeStatus = message => { el('claude-durum').textContent = message; };

  function renderAnalysis() {
    const root = el('sonuc');
    root.replaceChildren();
    const { saniye, hedef, durum, oneri, bolumler, yapi, notlar, slaytlar } = analysis;
    add(root, 'p', `Tahmin ${sureMetni(saniye)} · Hedef ${sureMetni(hedef)} · ${durum} · Dakikada ${analysis.hiz} kelime`);
    const meter = add(root, 'meter');
    meter.max = Math.max(hedef * 1.2, saniye);
    meter.low = hedef * .9;
    meter.high = hedef * 1.1;
    meter.optimum = hedef;
    meter.value = saniye;
    meter.setAttribute('aria-label', 'Konuşma süresi tahmini (saniye)');
    if (oneri) add(root, 'p', oneri);
    add(root, 'h4', 'Bölüm süreleri');
    table(root, ['Bölüm', 'Kelime', 'Tahmin'], bolumler.map(b => [b.baslik, b.kelime, sureMetni(b.saniye)]));
    const details = add(root, 'details');
    add(details, 'summary', 'Bölümlerdeki cümle uzunlukları');
    const lengths = add(details, 'ul');
    for (const b of bolumler) {
      const length = cumleOrtalamasi(b.ortalamaCumle);
      add(lengths, 'li', `${b.baslik} · Ortalama ${length} kelime · En uzun ${b.enUzunCumleKelime} kelime`);
    }
    list(root, 'Yapı kontrol listesi', yapi.map(y => `${y.ad} · ${y.var ? `Var (“${y.kanit}”)` : y.oneri}`));
    list(root, 'Anlaşılırlık', notlar.slice(0, 100).map(n => `“${n.kanit}” · ${n.seviye === 'bilgi' ? 'Bilgi · ' : ''}${n.aciklama}`),
      'İncelenen kurallarda öneri bulunmadı.');
    if (notlar.length > 100) add(root, 'p', `İlk 100 not gösteriliyor. Markdown raporunda ${notlar.length} not var.`);
    if (slaytlar.length) list(root, 'Slayt yoğunluğu', slaytlar.map(s =>
      `${s.baslik} · ${s.kelime} kelime · ${s.madde} madde · %${Math.round(s.oran * 100)} ortak kelime. ${s.notlar.join(' ')}`));
    list(root, 'Rubrik', scores.olcutler.map(p => `${p.ad} · ${p.puan}/4 · ${p.gerekce}`));
  }

  const timeRows = () => times.map((seconds, i) => {
    const { baslik, saniye } = analysis.bolumler[i];
    const delta = Math.round(seconds - saniye);
    return [baslik, sureMetni(saniye), sureMetni(seconds), `${delta > 0 ? '+' : ''}${delta} sn`];
  });

  function tick() {
    el('sayac').textContent = `${analysis.bolumler[times.length].baslik} · ${sureMetni(Math.max(0, Date.now() - started) / 1000)}`;
  }

  function renderTimer() {
    clearInterval(interval);
    const running = started !== null;
    el('baslat').disabled = running;
    el('sonraki').disabled = !running || times.length + 1 >= analysis.bolumler.length;
    el('bitir').disabled = !running;
    el('sayac').hidden = !running;
    if (running) {
      tick();
      interval = setInterval(tick, 250);
    }
    const root = el('gercek');
    root.replaceChildren();
    if (times.length) {
      const total = times.reduce((sum, time) => sum + time, 0);
      add(root, 'h4', 'Gerçek prova süreleri');
      add(root, 'p', `Toplam ${sureMetni(total)} · ${times.length}/${analysis.bolumler.length} bölüm`);
      table(root, ['Bölüm', 'Tahmin', 'Gerçek', 'Fark'], timeRows());
    }
  }

  function renderFeedback() {
    const root = el('claude-sonuc');
    root.replaceChildren();
    if (!feedback) return;
    const { acilis, sorular, bolumler } = feedback.veri;
    add(root, 'h4', '30 saniyelik açılış alternatifi');
    add(root, 'p', acilis);
    list(root, 'Olası dinleyici soruları', sorular, 'Soru eklenmedi.');
    list(root, 'Claude’un bölüm önerileri', bolumler.map(b => `${analysis.bolumler[b.bolum - 1].baslik} · “${b.alinti}” · ${b.geri_bildirim}`),
      'Doğrulanmış bölüm önerisi bulunmadı.');
  }

  function clearReport() {
    clearInterval(interval);
    analysis = scores = feedback = undefined;
    times = [];
    started = null;
    el('rapor').hidden = true;
    el('istem').value = '';
    el('istem-alani').hidden = true;
    el('aktarim').open = false;
    claudeStatus('');
    for (const id of ['sonuc', 'gercek', 'claude-sonuc', 'sayac']) el(id).replaceChildren();
  }

  function analyze() {
    const result = sunumCozumle(el('metin').value, {
      hedefDakika: el('hedef').valueAsNumber, slaytMetni: el('slayt').value
    });
    if (!result.kelime) {
      status('Konuşma metninde en az bir kelime olmalı.');
      return false;
    }
    analysis = result;
    scores = rubrik(analysis);
    el('rapor').hidden = false;
    renderAnalysis();
    renderTimer();
    return true;
  }

  form.addEventListener('input', event => {
    if (analysis && ['metin', 'slayt', 'hedef'].some(key => event.target === el(key))) {
      clearReport();
      status('Metin veya hedef değişti. Güncel rapor için yeniden çözümleyin.');
    } else {
      el('istem').value = '';
      el('istem-alani').hidden = true;
    }
    kaydet();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!analysis && !analyze()) return;
    status('Sunum raporu hazır.');
    el('rapor-baslik').focus();
    kaydet();
  });

  el('baslat').addEventListener('click', () => {
    times = [];
    started = Date.now();
    renderTimer();
    (el('sonraki').disabled ? el('bitir') : el('sonraki')).focus();
    status('Sesli prova başladı.');
    kaydet();
  });

  function markSection(finish) {
    const now = Date.now();
    times.push(Math.max(0, now - started) / 1000);
    started = finish ? null : now;
    renderTimer();
    if (finish) el('baslat').focus();
    else if (el('sonraki').disabled) el('bitir').focus();
    status(finish ? 'Sesli prova tamamlandı.' : `Sıradaki bölüm “${analysis.bolumler[times.length].baslik}”.`);
    kaydet();
  }

  el('sonraki').addEventListener('click', () => markSection(false));
  el('bitir').addEventListener('click', () => markSection(true));

  el('claude-ac').addEventListener('click', async () => {
    const current = analysis;
    const prompt = sunumIstemi(el('metin').value, analysis, { tur: el('tur').value, dinleyici: el('dinleyici').value });
    const field = el('istem');
    field.value = prompt;
    el('istem-alani').hidden = false;
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      if (analysis !== current || field.value !== prompt) return;
      field.focus();
      field.select();
      status('Otomatik kopyalama başarısız oldu. Seçili istemi kopyalayıp Claude’u açın.');
      return;
    }
    if (analysis !== current || field.value !== prompt) return;
    window.open('https://claude.ai/new', '_blank', 'noopener');
    status('İstem panoya kopyalandı. Claude sekmesi açılmadıysa hazır istemin altındaki bağlantıyı kullanın.');
  });

  el('claude-form').addEventListener('input', () => {
    feedback = undefined;
    renderFeedback();
    claudeStatus('');
    kaydet();
  });
  function importFeedback() {
    const result = sunumYaniti(el('claude').value, analysis.bolumler);
    if (result.hata) {
      claudeStatus(result.hata);
      return;
    }
    feedback = result;
    renderFeedback();
    claudeStatus(`Claude yanıtı eklendi. ${result.atilan} geçersiz veya doğrulanamayan öğe atlandı.`);
  }
  el('claude-form').addEventListener('submit', event => {
    event.preventDefault();
    importFeedback();
    kaydet();
  });

  el('indir').addEventListener('click', () => {
    const markdown = sunumMarkdown(analysis, scores, { times, feedback: feedback?.veri });
    const url = URL.createObjectURL(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }));
    const link = add(document.body, 'a');
    link.href = url;
    link.download = 'sunum-provasi.md';
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  el('yazdir').addEventListener('click', () => {
    document.body.classList.add('sunum-yazdir');
    try { window.print(); } finally { document.body.classList.remove('sunum-yazdir'); }
  });

  return {
    snapshot: () => ({ fields: Object.fromEntries(fields.map(key => [key, el(key).value])),
      analyzed: Boolean(analysis), times, started, reviewed: Boolean(feedback) }),
    restore(saved) {
      if (!saved) return;
      for (const key of fields) if (typeof saved.fields?.[key] === 'string') el(key).value = saved.fields[key];
      if (!saved.analyzed || !form.checkValidity() || !analyze()) return;
      times = Array.isArray(saved.times) ? saved.times.slice(0, analysis.bolumler.length) : [];
      if (times.length < analysis.bolumler.length && Number.isFinite(saved.started)) started = saved.started;
      renderTimer();
      if (saved.reviewed) {
        el('aktarim').open = true;
        importFeedback();
      }
    },
    reset() {
      form.reset();
      el('claude-form').reset();
      clearReport();
      status('');
    }
  };
}
