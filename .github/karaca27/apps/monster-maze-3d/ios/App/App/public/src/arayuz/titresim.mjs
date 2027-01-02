// Titreşim. Capacitor Haptics köprüsü varsa onu kullanır.
// Köprü yoksa tarayıcının vibrate işlevini dener. İkisi de yoksa sessizce geçer.
const TARIF = {
  adim:    { kopru: ['impact', { style: 'LIGHT' }], ms: 8 },
  tas:     { kopru: ['impact', { style: 'MEDIUM' }], ms: 18 },
  carpma:  { kopru: ['impact', { style: 'HEAVY' }], ms: 40 },
  lav:     { kopru: ['notification', { type: 'ERROR' }], ms: [30, 40, 30] },
  kayma:   { kopru: ['impact', { style: 'LIGHT' }], ms: 12 },
  ruzgar:  { kopru: ['impact', { style: 'MEDIUM' }], ms: 24 },
  kazanma: { kopru: ['notification', { type: 'SUCCESS' }], ms: [20, 50, 20, 50, 40] },
  bitti:   { kopru: ['notification', { type: 'WARNING' }], ms: [60, 60, 60] },
};

export function titresimKur({ acikMi, gunluk }) {
  const kopru = () => {
    const c = window.Capacitor;
    return c && c.Plugins && c.Plugins.Haptics ? c.Plugins.Haptics : null;
  };
  return {
    titret(ad) {
      const tarif = TARIF[ad];
      if (!acikMi() || !tarif) return;
      if (gunluk) gunluk.push(ad);
      try {
        const h = kopru();
        if (h && typeof h[tarif.kopru[0]] === 'function') {
          const soz = h[tarif.kopru[0]](tarif.kopru[1]);
          if (soz && typeof soz.catch === 'function') soz.catch(() => {});
        } else if (typeof navigator.vibrate === 'function') {
          navigator.vibrate(tarif.ms);
        }
      } catch { /* titreşim yoksa oyun sürer */ }
    },
  };
}
