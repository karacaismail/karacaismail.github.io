// Öğretici ve bir kez çıkan açıklamalar.
// Öğretici adımları oyuncu işi yapınca geçer, süreyle kaybolmaz.
import { LEVELS } from '../kurallar/icerik.mjs';
import { t } from '../metin/metin.mjs';

const NOT_ADIM = 4; // açıklama bu kadar adımdan sonra kapanır

export function ipucuKur({ gorulenOku, gorulenYaz, girdiTuru }) {
  const kutu = document.getElementById('ipucu');
  const metin = document.getElementById('ipucuMetni');
  const dugmeMetni = document.getElementById('ipucuGecMetni');
  let ogretici = null;   // { adim: 0 | 1 | 2 }
  let not = null;        // { ad, kalan }

  function ciz() {
    let yazi = null, dugme = null;
    if (not) {
      yazi = t(`ipucu.${not.ad}`); dugme = t('ogretici.tamam');
    } else if (ogretici) {
      yazi = ogretici.adim === 0
        ? t(girdiTuru() === 'dokunma' ? 'ogretici.yuruDokunma' : 'ogretici.yuruKlavye')
        : t(ogretici.adim === 1 ? 'ogretici.tas' : 'ogretici.kapi');
      dugme = t('ogretici.gec');
    }
    if (yazi === null) {
      kutu.classList.add('gizli');
      kutu.setAttribute('inert', '');
      return;
    }
    if (metin.textContent !== yazi) metin.textContent = yazi;
    if (dugmeMetni.textContent !== dugme) dugmeMetni.textContent = dugme;
    kutu.classList.remove('gizli');
    kutu.removeAttribute('inert');
  }

  function notGoster(ad) {
    if (gorulenOku()[ad]) return;
    gorulenYaz(ad);
    not = { ad, kalan: NOT_ADIM };
    ciz();
  }

  return {
    bolumBasladi(idx) {
      const level = LEVELS[idx];
      ogretici = level.tutorial && !gorulenOku().ogretici ? { adim: 0 } : null;
      not = null;
      if (!ogretici) {
        const yeni = level.hazards.find((h) => !gorulenOku()[h]);
        if (yeni) { gorulenYaz(yeni); not = { ad: yeni, kalan: NOT_ADIM }; }
      }
      ciz();
    },
    olay(o) {
      if (o.tur === 'adim') {
        if (ogretici && ogretici.adim === 0) ogretici.adim = 1;
        if (not && --not.kalan <= 0) not = null;
      } else if (o.tur === 'tas') {
        if (ogretici && ogretici.adim < 2) ogretici.adim = 2;
      } else if (o.tur === 'kazandi') {
        if (ogretici) { ogretici = null; gorulenYaz('ogretici'); }
        not = null;
      } else if (o.tur === 'carpma' && o.hasar) {
        notGoster('duvar');
      } else {
        return;
      }
      ciz();
    },
    gec() {
      if (not) not = null;
      else if (ogretici) { ogretici = null; gorulenYaz('ogretici'); }
      ciz();
    },
    gizle() { ogretici = null; not = null; ciz(); },
    yenile: ciz,
  };
}
