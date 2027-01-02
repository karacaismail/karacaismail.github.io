// css/tokenlar.css içindeki tokenları JS tarafına taşır.
// Çözücüler saftır. DOM'a yalnız tokenOku dokunur.

export function sureCoz(metin) {
  const m = String(metin).trim();
  const n = parseFloat(m);
  if (!Number.isFinite(n)) return 0;
  return /ms$/.test(m) ? n : /s$/.test(m) ? n * 1000 : n;
}

export function sayiCoz(metin) {
  const n = parseFloat(String(metin));
  return Number.isFinite(n) ? n : 0;
}

export function diziCoz(metin) {
  return String(metin)
    .trim()
    .split(/[\s,]+/)
    .filter((p) => p !== '')
    .map(Number)
    .filter(Number.isFinite);
}

// cubic-bezier(x1, y1, x2, y2) metnini 0..1 aralığında bir işleve çevirir.
// Metin çözülemezse hareket atlanır. Yasak doğrusal harekete düşülmez.
export function egriCoz(metin) {
  const e = String(metin).match(/cubic-bezier\(([^)]+)\)/);
  const p = e ? e[1].split(',').map((v) => parseFloat(v)) : [];
  if (p.length !== 4 || p.some((v) => !Number.isFinite(v))) return () => 1;
  const [x1, y1, x2, y2] = p;
  const nokta = (t, a, b) => {
    const u = 1 - t;
    return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t;
  };
  return (x) => {
    if (!(x > 0)) return 0;
    if (x >= 1) return 1;
    let alt = 0;
    let ust = 1;
    for (let i = 0; i < 30; i++) {
      const orta = (alt + ust) / 2;
      if (nokta(orta, x1, x2) < x) alt = orta;
      else ust = orta;
    }
    return nokta((alt + ust) / 2, y1, y2);
  };
}

export function tokenOku() {
  const cs = getComputedStyle(document.documentElement);
  const metin = (ad) => cs.getPropertyValue(`--${ad}`).trim();
  const kokYazi = parseFloat(cs.fontSize) || 0;
  return {
    kokYazi,
    metin,
    sayi: (ad) => sayiCoz(metin(ad)),
    sure: (ad) => sureCoz(metin(ad)),
    dizi: (ad) => diziCoz(metin(ad)),
    egri: (ad) => egriCoz(metin(ad)),
    // rem ya da px uzunluğu CSS pikseline çevirir
    uzunluk: (ad) => {
      const m = metin(ad);
      return /rem$/.test(m) ? sayiCoz(m) * kokYazi : sayiCoz(m);
    }
  };
}
