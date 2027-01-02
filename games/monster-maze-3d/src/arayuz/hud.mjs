// HUD. Yalnız değer değişince DOM'a yazar.
import { saatMetni } from '../metin/metin.mjs';

export function hudKur() {
  const can = document.getElementById('hudCanDeger');
  const tas = document.getElementById('hudTasDeger');
  const sure = document.getElementById('hudSureDeger');
  const bolum = document.getElementById('hudBolum');
  const son = { can: null, tas: null, sure: null, bolum: null };
  let yazma = 0;
  const yaz = (el, ad, deger) => {
    if (son[ad] === deger) return;
    son[ad] = deger;
    el.textContent = deger;
    yazma++;
  };
  return {
    guncelle(d) {
      yaz(can, 'can', `${Math.max(0, d.can)}/${d.azamiCan}`);
      yaz(tas, 'tas', `${d.tas}/${d.toplamTas}`);
      yaz(sure, 'sure', saatMetni(d.sureMs));
    },
    bolumAdi(metin) { yaz(bolum, 'bolum', metin); },
    yazma: () => yazma,
  };
}
