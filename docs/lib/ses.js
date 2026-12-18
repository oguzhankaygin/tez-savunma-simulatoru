// Ses özellikleri için tarayıcıdan bağımsız yardımcılar.
export const KAYIT_SINIRI_MS = 5 * 60 * 1000;
const KAYIT_TURLERI = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];

export function turkceSesSec(sesler = []) {
  const turkce = sesler.filter(ses => /^tr(?:[-_]|$)/i.test(ses.lang ?? ''));
  return turkce.find(ses => ses.localService) ?? turkce[0] ?? null;
}

export function kayitTuruSec(destekleniyor = () => false) {
  return KAYIT_TURLERI.find(tur => {
    try {
      return destekleniyor(tur);
    } catch {
      return false;
    }
  }) ?? '';
}

export function sureBicimle(ms) {
  const saniye = Math.max(0, Math.round((Number(ms) || 0) / 1000));
  return `${Math.floor(saniye / 60)}:${String(saniye % 60).padStart(2, '0')}`;
}

export function mikrofonHatasi(hata) {
  const ad = hata?.name;
  if (ad === 'NotAllowedError' || ad === 'SecurityError') return 'Mikrofon izni verilmedi. Tarayıcı ayarlarından bu site için mikrofona izin verin veya yazılı yanıtlayın.';
  if (ad === 'NotFoundError' || ad === 'OverconstrainedError') return 'Mikrofon bulunamadı. Yazılı yanıtlayabilirsiniz.';
  if (ad === 'NotReadableError') return 'Mikrofon başka bir uygulama tarafından kullanılıyor olabilir.';
  return 'Kayıt başlatılamadı. Yazılı yanıtlayabilirsiniz.';
}
