// Tohumlu, belirlenimci rastgelelik. Math.random kullanılmaz.

/** İki tam sayıyı tek 32 bit tohuma karıştırır. */
export function karistir(a, b = 0, c = 0) {
  let h = (a >>> 0) ^ 0x9e3779b9;
  for (const v of [b, c]) {
    h = Math.imul(h ^ (v >>> 0), 0x85ebca6b);
    h ^= h >>> 13;
    h = Math.imul(h, 0xc2b2ae35);
    h ^= h >>> 16;
  }
  return h >>> 0;
}

/** mulberry32. Dönen işlev [0,1) üretir. */
export function rastgele(tohum) {
  let s = tohum >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.tam = (n) => Math.floor(r() * n);
  r.aralik = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.sec = (dizi) => dizi[Math.floor(r() * dizi.length)];
  r.olasi = (p) => r() < p;
  // Box-Muller, ölçüm botlarının sapması için
  r.normal = () => {
    const u = Math.max(r(), 1e-12);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
  };
  return r;
}

/** "2027-01-01" biçimindeki yerel tarihten Günün Duvarı tohumu. */
export function gunlukTohum(tarih) {
  return Number(String(tarih).replaceAll('-', '')) >>> 0;
}
