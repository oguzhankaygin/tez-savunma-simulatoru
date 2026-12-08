import { genelOdevSorulari, odevCozumle, odevTuru } from './odev.js';
import { soruSayisi, soruSec } from './sorular.js';
import { kuralGeriBildirimi } from './prova.js';

export function oturumBaslat(input, now, seed) {
  const count = soruSayisi[input.sure] ?? 5;
  const homework = input.tur === odevTuru ? odevCozumle(input.odev ?? '', count) : null;
  const questions = homework
    ? [...homework.sorular, ...genelOdevSorulari(count - homework.sorular.length)]
    : soruSec(input, seed);
  const kayitlar = questions.map(soru => ({ soru }));
  const odevDurumu = homework?.neden ? `${homework.neden} Genel ödev savunma soruları kullanılacak.`
    : homework && homework.sorular.length < count ? 'Kalan sorular genel ödev savunma sorularıyla tamamlandı.' : '';
  return { kayitlar, odevDurumu, ...(homework ? { odev: input.odev ?? '' } : {}), index: 0, bitis: now + input.sure * 60000, sure: input.sure, asama: 'yanit' };
}

export function sureBilgisi(oturum, now) {
  const count = oturum.kayitlar.length;
  return {
    kalan: Math.max(0, Math.ceil((oturum.bitis - now) / 1000)),
    soruBasi: count === 0 ? 0 : Math.ceil(oturum.sure * 60 / count)
  };
}

export function yanitKaydet(oturum, yanit, sesli) {
  const record = oturum.kayitlar[oturum.index];
  record.yanit = yanit;
  record.sesli = Boolean(sesli && !yanit.trim());
  record.geriBildirim = yanit.trim() ? kuralGeriBildirimi(yanit, record.soru) : [];
  oturum.asama = 'puan';
}
