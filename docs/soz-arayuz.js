import { dosyaBagla } from './lib/metin-dosya.js';
import { sesArayuzu } from './ses-arayuz.js';
import { turler, basamaklar, sonuclar, gorevler, haftalik, gunlukOku, sozIstemi, sozDogrula } from './lib/soz-alma.js';

export function sozArayuzu(save, istemAc, markdownIndir) {
  const el = id => document.getElementById('soz-' + id);
  const ses = sesArayuzu({ onEk: 'soz-', yalnizYerel: true });
  const okumayiIptal = dosyaBagla(el('not'), el('dosya'), el('dosya-durum'));
  let kayitlar = [];
  let gorev;
  let sira = 0;
  let sayac;
  const basamak = () => el('basamak').selectedIndex + 1;
  const bildir = mesaj => { el('durum').textContent = mesaj; };

  function doldur(id, liste) {
    for (const ad of liste) el(id).add(new Option(ad || 'Seçin', ad));
  }
  doldur('tur', turler);
  doldur('basamak', ['1 · Sesli oku', '2 · Kendi sözlerinle anlat', '3 · Takip sorusunu yanıtla']);
  doldur('sonuc', ['', ...sonuclar]);
  for (const id of ['once', 'sonra']) doldur(id, ['', ...Array.from({ length: 11 }, (_, i) => String(i))]);

  function sayaciBitir() {
    clearInterval(sayac);
    el('sayac').textContent = '';
  }

  function kilitle(kilitli) {
    for (const id of ['not', 'dosya', 'tur', 'basamak', 'baslat']) el(id).disabled = kilitli;
  }

  function kapat() {
    kilitle(false);
    sayaciBitir();
    ses.sifirla();
    el('kart').hidden = true;
    el('ek').hidden = true;
    for (const id of ['once', 'sonra', 'sonuc', 'yanit', 'ek-yanit']) el(id).value = '';
    for (const id of ['alinti', 'cumle', 'soru', 'gorev', 'yonerge', 'kayit-bilgi']) el(id).textContent = '';
    el('gercek').checked = false;
    gorev = null;
    bildir('');
  }

  function aktarimiTemizle() {
    el('aktar').hidden = true;
    el('istem').value = el('json').value = '';
    el('pano').textContent = el('bildirim').textContent = '';
  }

  el('not').addEventListener('input', () => {
    if (gorev) kapat();
    sira = 0;
    aktarimiTemizle();
  });
  el('rol').addEventListener('change', aktarimiTemizle);
  for (const id of ['tur', 'basamak']) el(id).addEventListener('change', kapat);
  el('baslat').addEventListener('click', () => {
    kapat();
    okumayiIptal();
    kilitle(true);
    gorev = gorevler(el('not').value, sira++)[el('tur').selectedIndex];
    el('kart').hidden = false;
    el('gorev').textContent = gorev.tur + (gorev.genel ? ' · Genel ders (temsilî)' : '');
    el('alinti').textContent = gorev.alinti;
    el('yonerge').textContent = basamaklar[basamak() - 1] + '.'
      + (gorev.tur === turler[2] && basamak() > 1 ? ' Hoca soruyor “Bu görüşü nasıl gerekçelendirirsin?” Kendi yanıtın için 30–60 saniye ayırabilirsin.' : '');
    el('cumle').textContent = gorev.cumle;
    el('takip').hidden = basamak() !== 3;
    ses.soruyaGec(gorev.cumle, { otomatik: false });
    el('gorev').focus();
  });

  el('hazirlan').addEventListener('click', () => {
    sayaciBitir();
    const bitis = Date.now() + 10000;
    el('sayac').textContent = '10 sn';
    sayac = setInterval(() => {
      const kalan = Math.ceil((bitis - Date.now()) / 1000);
      if (kalan > 0) el('sayac').textContent = kalan + ' sn';
      else {
        sayaciBitir();
        bildir('Hazırlık süresi bitti. Hazır olduğunuzda devam edin.');
      }
    }, 250);
  });
  el('takip').addEventListener('click', () => {
    sayaciBitir();
    el('takip').hidden = true;
    el('ek').hidden = false;
    el('soru').textContent = gorev.takip;
    el('soru').focus();
    ses.takipOku(gorev.takip);
  });
  el('kapat').addEventListener('click', () => {
    kapat();
    el('baslat').focus();
    bildir('Bu turu geçtiniz. Dilediğinizde yeniden deneyebilirsiniz.');
  });

  function ozet() {
    const { sayi, degisim, gercek, hedef } = haftalik(kayitlar);
    const fark = degisim === null ? 'henüz veri yok' : degisim.toLocaleString('tr', { maximumFractionDigits: 2 });
    return `Bu hafta (pazartesiden beri) · ${sayi} prova · Gerçek derste ${gercek} kez söz alma\nOrtalama kaygı değişimi (sonra − önce) · ${fark}\nGelecek hafta için öneri · ${hedef}. basamağı bir kez dene. ${basamaklar[hedef - 1]}.`;
  }

  function satir(k) {
    return `${new Date(k.tarih).toLocaleDateString('tr')} · ${k.tur} · ${k.basamak}. basamak · ${k.sonuc} · Kaygı ${k.once} → ${k.sonra}`;
  }

  function goster() {
    el('ozet').textContent = ozet();
    el('gecmis').replaceChildren();
    for (const k of kayitlar) {
      const li = document.createElement('li');
      li.textContent = satir(k);
      const label = document.createElement('label');
      label.className = 'check';
      const kutu = document.createElement('input');
      kutu.type = 'checkbox';
      kutu.checked = k.gercek;
      kutu.setAttribute('aria-label', 'Gerçek derste söz aldım · ' + satir(k));
      kutu.addEventListener('change', () => {
        k.gercek = kutu.checked;
        if (k.gercek) k.gercekTarih = Date.now();
        else delete k.gercekTarih;
        el('ozet').textContent = ozet();
        save();
      });
      label.append(kutu, ' Gerçek derste söz aldım');
      li.append(label);
      el('gecmis').append(li);
    }
  }

  el('form').addEventListener('submit', olay => {
    olay.preventDefault();
    if (!gorev) return;
    const sonuc = el('sonuc').value;
    for (const id of ['once', 'sonra', 'sonuc']) {
      if (!el(id).value) {
        bildir('Günlük için iki kaygı düzeyini ve nasıl geçtiğini seçin. Kaydetmeden de geçebilirsiniz.');
        el(id).focus();
        return;
      }
    }
    if (sonuc === 'Söyledim' && !el('takip').hidden) {
      bildir('Üçüncü basamağı tamamlamak için takip sorusuna geçin.');
      el('takip').focus();
      return;
    }
    kayitlar.unshift({ tarih: Date.now(), tur: gorev.tur, basamak: basamak(), sonuc,
      once: Number(el('once').value), sonra: Number(el('sonra').value), gercek: el('gercek').checked });
    kapat();
    goster();
    save();
    el('baslat').focus();
    bildir('Günlüğe eklendi. Aynı basamağı tekrar deneyebilirsiniz.');
  });
  el('indir').addEventListener('click', () => {
    const liste = kayitlar.map(k => `- ${satir(k)} · Gerçek derste söz aldım: ${k.gercek ? new Date(k.gercekTarih ?? k.tarih).toLocaleDateString('tr') : 'Hayır'}`);
    markdownIndir(['# Katılım günlüğü', '', ozet(), '', ...liste].join('\n'), 'katilim-gunlugu.md');
  });
  el('ac').addEventListener('click', () => {
    el('aktar').hidden = false;
    istemAc(sozIstemi(el('not').value, el('rol').value), el('istem'), mesaj => { el('pano').textContent = mesaj; });
  });
  el('json').addEventListener('input', () => { el('bildirim').textContent = ''; });
  el('dogrula').addEventListener('click', () => {
    const veri = sozDogrula(el('json').value, el('not').value);
    el('bildirim').textContent = veri ? `“${veri.alinti}”\nClaude önerisi (temsilî) · ${veri.geriBildirim}`
      : 'JSON biçimini ve alıntının ders notunda birebir geçtiğini kontrol edin.';
  });

  document.addEventListener?.('visibilitychange', () => {
    if (!document.hidden) el('ozet').textContent = ozet();
  });
  goster();
  return {
    snapshot: () => kayitlar,
    restore(veri) { kayitlar = gunlukOku(veri); goster(); },
    reset() {
      el('form').reset();
      kapat();
      aktarimiTemizle();
      sira = 0;
      kayitlar = [];
      goster();
    }
  };
}
