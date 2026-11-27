import { soruSec } from './sorular.js';
import { kuralGeriBildirimi } from './prova.js';

export function oturumBaslat(input, now, seed) {
  const kayitlar = soruSec(input, seed).map(soru => ({ soru }));
  return { kayitlar, index: 0, bitis: now + input.sure * 60000, sure: input.sure, asama: 'yanit' };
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
