import { KAYIT_SINIRI_MS, kayitTuruSec, mikrofonHatasi, sureBicimle, turkceSesSec } from './lib/ses.js';

// Jüri sorusunu cihazın konuşma sentezleyicisiyle okur ve sözlü yanıtı yalnızca bu sayfada kaydeder.
export function sesArayuzu({ onEk = '', yalnizYerel = false, kayitAlindi = () => {} } = {}) {
  const byId = id => document.getElementById(onEk + id);
  const sentez = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window ? window.speechSynthesis : null;
  const kayitVar = Boolean(navigator.mediaDevices?.getUserMedia) && 'MediaRecorder' in window;
  const durum = byId('ses-durum');
  const oynatici = byId('kayit-oynatici');
  let soruMetni = '';
  let etkin = null; // { kaydedici, akis, baslangic, sayac }
  let kayitUrl = '';
  let surum = 0;

  byId('soru-oku').hidden = !sentez;
  byId('otomatik-oku-alani').hidden = !sentez;
  byId('kayit-dugme').hidden = !kayitVar;
  byId('ses-araclari').hidden = !sentez && !kayitVar;

  function oku() {
    if (!sentez || !soruMetni) return;
    sentez.cancel();
    const soz = new SpeechSynthesisUtterance(soruMetni);
    soz.lang = 'tr-TR';
    const ses = turkceSesSec(sentez.getVoices());
    if (yalnizYerel && !ses?.localService) {
      durum.textContent = 'Cihazda yerel Türkçe ses bulunamadı. Metni ekrandan takip edebilirsiniz.';
      return;
    }
    if (ses) soz.voice = ses;
    else durum.textContent = 'Cihazda Türkçe ses bulunamadı; soru varsayılan sesle okunuyor.';
    soz.rate = 0.95;
    sentez.speak(soz);
  }

  function dugmeyiGuncelle(kayitta) {
    byId('kayit-dugme').textContent = kayitta ? 'Kaydı durdur' : 'Yanıtımı kaydet';
    byId('kayit-dugme').setAttribute('aria-pressed', String(kayitta));
    if (!kayitta) byId('kayit-sure').textContent = '';
  }

  function kaydiSil() {
    if (kayitUrl) URL.revokeObjectURL(kayitUrl);
    kayitUrl = '';
    oynatici.removeAttribute('src');
    oynatici.load?.();
    byId('kayit-alani').hidden = true;
  }

  // Her kayıt kendi akışını, parçalarını ve sayacını taşır; eski kaydın olayları yenisine dokunmaz.
  function kapat(kayit) {
    clearInterval(kayit.sayac);
    kayit.akis.getTracks().forEach(iz => iz.stop());
    if (etkin === kayit) {
      etkin = null;
      dugmeyiGuncelle(false);
    }
  }

  async function baslat() {
    const benimSurum = ++surum;
    sentez?.cancel();
    durum.textContent = 'Mikrofon izni bekleniyor…';
    let akis;
    try {
      akis = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (hata) {
      if (benimSurum === surum) durum.textContent = mikrofonHatasi(hata);
      return;
    }
    if (benimSurum !== surum) {
      akis.getTracks().forEach(iz => iz.stop());
      return;
    }
    const tur = kayitTuruSec(t => MediaRecorder.isTypeSupported(t));
    let kaydedici;
    try {
      kaydedici = new MediaRecorder(akis, tur ? { mimeType: tur } : undefined);
    } catch (hata) {
      akis.getTracks().forEach(iz => iz.stop());
      durum.textContent = mikrofonHatasi(hata);
      return;
    }
    const kayit = { kaydedici, akis, baslangic: Date.now(), sayac: null };
    const parcalar = [];
    kaydedici.addEventListener('dataavailable', olay => { if (olay.data.size) parcalar.push(olay.data); });
    kaydedici.addEventListener('stop', () => {
      const sure = Date.now() - kayit.baslangic;
      kapat(kayit);
      if (benimSurum !== surum || !parcalar.length) return;
      kaydiSil();
      kayitUrl = URL.createObjectURL(new Blob(parcalar, { type: kaydedici.mimeType || tur || 'audio/webm' }));
      oynatici.src = kayitUrl;
      byId('kayit-alani').hidden = false;
      byId('kayit-bilgi').textContent = `Yanıt kaydınız (${sureBicimle(sure)}). Dinleyip öz değerlendirmenizi buna göre yapın.`;
      durum.textContent = 'Kayıt tamamlandı.';
      kayitAlindi();
    });
    akis.getTracks().forEach(iz => iz.addEventListener('ended', () => {
      if (etkin === kayit) durdur();
    }));
    etkin = kayit;
    try {
      kaydedici.start(1000);
    } catch (hata) {
      kapat(kayit);
      durum.textContent = mikrofonHatasi(hata);
      return;
    }
    const guncelle = () => {
      const gecen = Date.now() - kayit.baslangic;
      byId('kayit-sure').textContent = `Kayıt ${sureBicimle(gecen)} / ${sureBicimle(KAYIT_SINIRI_MS)}`;
      if (gecen >= KAYIT_SINIRI_MS) durdur();
    };
    kayit.sayac = setInterval(guncelle, 500);
    guncelle();
    dugmeyiGuncelle(true);
    durum.textContent = 'Kayıt başladı. Yanıtınızı sesli verin.';
  }

  function durdur() {
    const kayit = etkin;
    if (!kayit) return;
    if (kayit.kaydedici.state === 'recording') kayit.kaydedici.stop();
    else kapat(kayit);
  }

  // Kayıt sürmüyorsa bekleyen mikrofon isteğini geçersiz kılar; tamamlanmış kayda dokunmaz.
  function bekleyeniIptal() {
    if (!etkin) surum++;
  }

  function sifirla() {
    surum++;
    soruMetni = '';
    sentez?.cancel();
    const kayit = etkin;
    if (kayit) {
      if (kayit.kaydedici.state === 'recording') kayit.kaydedici.stop();
      kapat(kayit);
    }
    kaydiSil();
    dugmeyiGuncelle(false);
    durum.textContent = '';
  }

  byId('soru-oku').addEventListener('click', oku);
  byId('kayit-dugme').addEventListener('click', () => (etkin ? durdur() : baslat()));

  return {
    soruyaGec(metin, { otomatik = true } = {}) {
      sifirla();
      soruMetni = metin;
      if (otomatik && byId('otomatik-oku').checked) oku();
    },
    takipOku(metin) {
      durum.textContent = '';
      bekleyeniIptal();
      durdur();
      soruMetni = metin;
      if (byId('otomatik-oku').checked) oku();
    },
    kayitDevam: () => Boolean(etkin),
    durdur,
    bekleyeniIptal,
    sifirla
  };
}
