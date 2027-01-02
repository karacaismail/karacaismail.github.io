// Titreşim köprüsü. Bütün titreşim buradan geçer.
// Sıra: yerel köprü (uygulama paketinde Capacitor Haptics), yoksa tarayıcının navigator.vibrate işlevi.
// İkisi de yoksa sessizce atlanır. Hiçbir yol hata fırlatmaz.

export function titresimOlustur(acik = true, ortam = globalThis) {
  const ayar = { acik };

  function yerelKopru() {
    const c = ortam.Capacitor;
    if (!c || typeof c.isNativePlatform !== 'function' || !c.isNativePlatform()) return null;
    const h = c.Plugins && c.Plugins.Haptics;
    return h && typeof h.vibrate === 'function' ? h : null;
  }

  function tarayici() {
    const n = ortam.navigator;
    return n && typeof n.vibrate === 'function' ? n : null;
  }

  // Kullanılacak yol: 'yerel', 'tarayici' ya da 'yok'.
  function yol() {
    try {
      if (yerelKopru()) return 'yerel';
      if (tarayici()) return 'tarayici';
    } catch {
      /* ortam okunamıyorsa titreşim yoktur */
    }
    return 'yok';
  }

  // desen: milisaniye ya da [titreşim, ara, titreşim] dizisi. Dönen değer kullanılan yoldur.
  function titret(desen) {
    if (!ayar.acik) return 'kapali';
    const dizi = (Array.isArray(desen) ? desen : [desen]).filter((v) => Number.isFinite(v) && v >= 0);
    if (!dizi.length) return 'yok';
    try {
      const yerel = yerelKopru();
      if (yerel) {
        // Yerel köprü desen almaz. Toplam süre kadar tek titreşim verilir.
        const toplam = dizi.reduce((a, b) => a + b, 0);
        const soz = yerel.vibrate({ duration: toplam });
        if (soz && typeof soz.catch === 'function') soz.catch(() => {});
        return 'yerel';
      }
      const n = tarayici();
      if (n) {
        n.vibrate(dizi.length === 1 ? dizi[0] : dizi);
        return 'tarayici';
      }
    } catch {
      /* titreşim başarısızsa oyun sürer */
    }
    return 'yok';
  }

  return { ayar, titret, yol };
}
