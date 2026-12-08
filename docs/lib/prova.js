import { kategoriler, containsTerm, normalize, tokens } from './sorular.js';

export const olcutler = {
  aciklik: 'Açıklık', kanit: 'Kanıt', tutarlilik: 'Tutarlılık', ozguven: 'Özgüven', literatur: 'Literatür'
};

export function kuralGeriBildirimi(yanit, soru) {
  const value = normalize(yanit);
  const feedback = [];
  if (tokens(value).length < 25) feedback.push({ id: 'kisa', metin: 'Yanıt 25 sözcükten kısa. Gerekçenizi ve bir örneği eklemeyi deneyin.' });
  if (!/\p{Nd}/u.test(value) && !['bulgu', 'gözlem', 'ölçüm', 'tablo', 'örnek', 'deney sonucu', 'katılımcı alıntısı'].some(term => containsTerm(value, term))) {
    feedback.push({ id: 'kanit', metin: 'Sayı veya kanıt belirteci bulunamadı. İddianızı çalışmanızdan somut bir dayanakla ilişkilendirin.' });
  }
  if (['bilmiyorum', 'emin değilim', 'fikrim yok'].some(term => containsTerm(value, term))) {
    feedback.push({ id: 'belirsizlik', metin: 'Emin olmadığınız noktayı ayırın ve bildiklerinizi hangi kanıtla destekleyebildiğinizi açıklayın.' });
  }
  if (soru.kategori === 'Sınırlılıklar' && /(?:^|[^\p{L}])(?:hiçbir\s+)?(?:sınırlılık|sınırlılığ(?:ımız|ım|ı)|kısıt(?:ımız|ım|ı)?)(?:\s+da)?\s+yok(?:tur)?(?!\p{L}|\s+say)/u.test(value)) {
    feedback.push({ id: 'sinir', metin: 'Yorumunuzun kapsamını daraltan somut bir koşul belirleyin.' });
  }
  if (soru.terimler.length && !soru.terimler.some(term => containsTerm(value, term))) {
    feedback.push({ id: 'terim', metin: `Yanıtınızı sorunun bir terimine doğrudan bağlayın (${soru.terimler.join(', ')}).` });
  }
  return feedback;
}

export function raporOlustur(kayitlar) {
  const categoryOrder = new Set([...kategoriler, ...kayitlar.map(record => record.soru.kategori)]);
  const kategorilerVePuanlar = [...categoryOrder].flatMap(kategori => {
    const records = kayitlar.filter(record => record.soru.kategori === kategori && record.puanlar);
    if (!records.length) return [];
    const ortalamalar = Object.fromEntries(Object.keys(records[0].puanlar).map(key =>
      [key, records.reduce((sum, record) => sum + record.puanlar[key], 0) / records.length]));
    const values = Object.values(ortalamalar);
    return [{ kategori, ortalamalar, ortalama: values.reduce((a, b) => a + b, 0) / values.length }];
  });
  const zayif = kategorilerVePuanlar.filter(item => item.ortalama < 3).sort((a, b) => a.ortalama - b.ortalama);
  const tekrar = kayitlar.filter(record =>
    !record.puanlar || Object.values(record.puanlar).some(score => score < 3) ||
    record.geriBildirim?.length || zayif.some(item => item.kategori === record.soru.kategori)
  );
  return { kategorilerVePuanlar, zayif, tekrar };
}

export const puanYaz = value => value.toLocaleString('tr', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const markdownText = value => value.replace(/\r?\n/g, ' ').replace(/[\\`*_{}\[\]()#+.!|<>~\-]/g, '\\$&');

export function markdownRapor(kayitlar, claude, reason = '') {
  const { kategorilerVePuanlar, zayif, tekrar } = raporOlustur(kayitlar);
  const lines = [kayitlar.some(item => item.soru.id?.startsWith('odev-')) ? '# Ödev sözlü kontrol provası' : '# Tez savunma provası', '', markdownText(reason), '', '## Öz değerlendirme', '',
    ...kategorilerVePuanlar.map(item => `- ${item.kategori} — ${Object.entries(item.ortalamalar).map(([key, value]) => `${olcutler[key]} ${puanYaz(value)}/5`).join(', ')}`),
    '', '## Zayıf kategoriler', '', ...(zayif.length ? zayif.map(item => `- ${item.kategori} — ${puanYaz(item.ortalama)}/5`) : ['Belirlenmedi.']),
    '', '## Tekrar çalışılacak sorular', '', ...(tekrar.length ? tekrar.map(item => `- ${markdownText(item.soru.soru)}`) : ['Belirlenmedi.']),
    '', '## Oturum kaydı', ''];
  if (!kategorilerVePuanlar.length) lines.splice(5, 0, 'Puanlanmış soru yok.');
  for (const item of kayitlar) {
    lines.push(`### ${markdownText(item.soru.soru)}`, '');
    if (item.soru.alinti) lines.push(`> ${markdownText(item.soru.alinti)}`, '');
    lines.push(item.sesli ? 'Sesli yanıt' : item.yanit ? markdownText(item.yanit) : 'Yanıtlanmadı.', '');
    if (item.puanlar) lines.push(Object.entries(item.puanlar).map(([key, value]) => `${olcutler[key]} ${value}/5`).join(', '), '');
    if (item.geriBildirim?.length) lines.push(...item.geriBildirim.map(feedback => `- **Kural** — ${markdownText(feedback.metin)}`), '');
  }
  if (claude) {
    const { veri, atilan } = claude;
    lines.push('## Claude değerlendirmesi', '', markdownText(veri.genel), '',
      ...Object.entries(veri.olcutler).map(([key, value]) => `- ${olcutler[key]} ${value}/5`), '',
      `Atlanan öğe sayısı: ${atilan}`, '');
    for (const item of veri.sorular) lines.push(`### ${markdownText(item.soru)}`, '',
      `> ${markdownText(item.alinti)}`, '', `- Güçlü yön — ${markdownText(item.guclu)}`,
      `- Geliştirme — ${markdownText(item.gelistir)}`, `- Takip sorusu — ${markdownText(item.takip_sorusu)}`, '');
    lines.push('### Çalışma planı', '', ...veri.calisma_plani.map(item => `- ${markdownText(item)}`));
  }
  return lines.join('\n') + '\n';
}
