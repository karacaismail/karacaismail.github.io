// Yarım Duvar: saf kural çekirdeği.
// Çizim, ses, DOM ve saat yoktur. Yalnız toplama, çıkarma, çarpma, bölme ve karekök kullanılır.
// Böylece aynı tohum ve aynı hamle günlüğü her motorda aynı durumu verir.
// Dışa açılan her işlev girdiyi değiştirmez: durum + girdi -> { durum, olaylar }.

export const G = 24;            // tahta genişliği (hücre)
export const Y = 32;            // tahta yüksekliği (hücre)
export const ADIM_HZ = 120;     // sabit benzetim adımı: 1/120 sn
export const TUGLA_ADIM = 20;   // bir tuğla (1 hücre) 20 adımda örülür: duvar ucu saniyede 6 hücre ilerler
export const RAHAT_ZAMAN = 0.6; // rahat modda tutarken zamanın akış oranı
export const RAHAT_EK_KESIM = 2;
export const KESIM_PUANI = 40;
export const TUGLA_ESIK = [0, 8, 15]; // hedefin üstünde yüzde puanı: 1, 2, 3 tuğla
export const EN_AZ_EKSEN = 0.25;      // çapraz sekmeden sonra her eksende en az hız payı

export const HUCRE_ACIK = 0, HUCRE_DOLU = 1, HUCRE_TAS = 2;
export const KENAR_YOK = 0, KENAR_CERCEVE = 1, KENAR_SAGLAM = 2, KENAR_YARIM = 3, KENAR_TAS = 4;
export const YARI_YOK = 0, YARI_BUYUYOR = 1, YARI_DAYANDI = 2, YARI_YARIM = 3, YARI_YIKILDI = 4;

export const TOP_TURLERI = {
  agir: { kod: 0, r: 1.2, hiz: 5 },
  cevik: { kod: 1, r: 0.7, hiz: 9 },
};
const TUR_ADI = ['agir', 'cevik'];
const DT = 1 / ADIM_HZ;
const DG = G + 1;

// ---------- tohumlu rastgelelik ----------
export function rastgeleUret(tohum) {
  let a = (tohum >>> 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function metinTohumu(metin) {
  let h = 2166136261;
  for (let i = 0; i < metin.length; i++) { h ^= metin.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) || 1;
}

// ---------- kurulum ----------
function tasKoy(d, sx, sy) {
  for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) d.hucre[(sy + dy) * G + sx + dx] = HUCRE_TAS;
  for (let i = 0; i < 2; i++) {
    d.yatay[sy * G + sx + i] = KENAR_TAS; d.yatay[(sy + 2) * G + sx + i] = KENAR_TAS;
    d.dikey[(sy + i) * DG + sx] = KENAR_TAS; d.dikey[(sy + i) * DG + sx + 2] = KENAR_TAS;
  }
  d.taslar.push({ x: sx, y: sy });
}

export function durumKur(tanim) {
  const r = rastgeleUret(tanim.tohum ?? 1);
  const toplar = tanim.toplar ?? [{ tur: 'agir' }];
  const n = toplar.length;
  const d = {
    hucre: new Uint8Array(G * Y),
    yatay: new Uint8Array(G * (Y + 1)),
    dikey: new Uint8Array(DG * Y),
    topSayisi: n,
    tx: new Float64Array(n), ty: new Float64Array(n), tvx: new Float64Array(n), tvy: new Float64Array(n),
    tr: new Float64Array(n), thiz: new Float64Array(n), ttur: new Uint8Array(n),
    taslar: [], duvarlar: [],
    hedef: tanim.hedef ?? 50,
    kesimHakki: (tanim.kesim ?? 5) + (tanim.rahat ? RAHAT_EK_KESIM : 0),
    kalan: 0, acikAlan: 0, dolu: 0, adimToplam: 0,
    rahat: !!tanim.rahat,
    saniyedeAdim: tanim.rahat ? ADIM_HZ * RAHAT_ZAMAN : ADIM_HZ,
    hedefBildirildi: false, bitti: false, gecildi: false,
    tuglaAdim: tanim.tuglaAdim ?? TUGLA_ADIM,
    onarimAcik: tanim.onarim ?? true,
    kesim: null,
    sayac: { kesim: 0, yikilan: 0, yarim: 0, dayanma: 0, dayananKesim: 0, onarim: 0 },
  };
  d.kalan = d.kesimHakki;
  for (let x = 0; x < G; x++) { d.yatay[x] = KENAR_CERCEVE; d.yatay[Y * G + x] = KENAR_CERCEVE; }
  for (let y = 0; y < Y; y++) { d.dikey[y * DG] = KENAR_CERCEVE; d.dikey[y * DG + G] = KENAR_CERCEVE; }

  if (tanim.taslar) {
    for (const t of tanim.taslar) tasKoy(d, t.x, t.y);
  } else {
    const adet = tanim.tasSayisi ?? 0;
    let deneme = 0;
    while (d.taslar.length < adet && deneme++ < 2000) {
      const sx = 3 + Math.floor(r() * (G - 7)), sy = 3 + Math.floor(r() * (Y - 7));
      let uygun = true;
      for (const t of d.taslar) if (Math.abs(t.x - sx) < 5 && Math.abs(t.y - sy) < 5) uygun = false;
      if (uygun) tasKoy(d, sx, sy);
    }
  }
  d.acikAlan = G * Y - d.taslar.length * 4;

  const carpan = tanim.hizCarpani ?? 1;
  for (let i = 0; i < n; i++) {
    const t = toplar[i], tur = TOP_TURLERI[t.tur] ?? TOP_TURLERI.agir;
    d.ttur[i] = tur.kod; d.tr[i] = tur.r;
    if (typeof t.x === 'number') {
      d.tx[i] = t.x; d.ty[i] = t.y;
    } else {
      let deneme = 0;
      for (;;) {
        const x = tur.r + 0.5 + r() * (G - 2 * tur.r - 1), y = tur.r + 0.5 + r() * (Y - 2 * tur.r - 1);
        let uygun = true;
        for (const s of d.taslar) {
          const cx = x < s.x ? s.x : x > s.x + 2 ? s.x + 2 : x, cy = y < s.y ? s.y : y > s.y + 2 ? s.y + 2 : y;
          if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < (tur.r + 0.5) * (tur.r + 0.5)) uygun = false;
        }
        for (let j = 0; j < i; j++) {
          const m = tur.r + d.tr[j] + 1;
          if ((x - d.tx[j]) * (x - d.tx[j]) + (y - d.ty[j]) * (y - d.ty[j]) < m * m) uygun = false;
        }
        if (uygun || deneme++ > 500) { d.tx[i] = x; d.ty[i] = y; if (uygun) break; }
      }
    }
    if (typeof t.vx === 'number') {
      d.tvx[i] = t.vx; d.tvy[i] = t.vy; d.thiz[i] = Math.sqrt(t.vx * t.vx + t.vy * t.vy);
    } else {
      const s = tur.hiz * carpan, a = 0.3 + 0.4 * r();
      d.thiz[i] = s;
      d.tvx[i] = (r() < 0.5 ? -1 : 1) * s * Math.sqrt(a);
      d.tvy[i] = (r() < 0.5 ? -1 : 1) * s * Math.sqrt(1 - a);
    }
  }
  return d;
}

function kopya(d) {
  const k = d.kesim;
  return {
    ...d,
    hucre: d.hucre.slice(), yatay: d.yatay.slice(), dikey: d.dikey.slice(),
    tx: d.tx.slice(), ty: d.ty.slice(), tvx: d.tvx.slice(), tvy: d.tvy.slice(),
    duvarlar: d.duvarlar.slice(),
    sayac: { ...d.sayac },
    kesim: k ? { ...k, yd: [k.yd[0], k.yd[1]], yu: [k.yu[0], k.yu[1]], yb: [k.yb[0], k.yb[1]] } : null,
  };
}

// ---------- geometri ----------
// Köşeye değen duvar kenarları: bit 0 herhangi bir duvar, bit 1 bırakılmış yarım duvar.
function koseBagi(d, cx, cy) {
  let m = 0, k;
  if (cx > 0) { k = d.yatay[cy * G + cx - 1]; if (k) m |= k === KENAR_YARIM ? 3 : 1; }
  if (cx < G) { k = d.yatay[cy * G + cx]; if (k) m |= k === KENAR_YARIM ? 3 : 1; }
  if (cy > 0) { k = d.dikey[(cy - 1) * DG + cx]; if (k) m |= k === KENAR_YARIM ? 3 : 1; }
  if (cy < Y) { k = d.dikey[cy * DG + cx]; if (k) m |= k === KENAR_YARIM ? 3 : 1; }
  return m;
}

function orulebilir(d, cx, cy, yatayMi, yon) {
  if (yatayMi) {
    const x = yon > 0 ? cx : cx - 1;
    if (x < 0 || x >= G || cy <= 0 || cy >= Y) return false;
    return d.yatay[cy * G + x] === 0 && d.hucre[(cy - 1) * G + x] === 0 && d.hucre[cy * G + x] === 0;
  }
  const y = yon > 0 ? cy : cy - 1;
  if (y < 0 || y >= Y || cx <= 0 || cx >= G) return false;
  return d.dikey[y * DG + cx] === 0 && d.hucre[y * G + cx - 1] === 0 && d.hucre[y * G + cx] === 0;
}

function azamiBoy(d, x, y, yatayMi, yon) {
  if (!orulebilir(d, x, y, yatayMi, yon)) return 0;
  let n = 0;
  for (;;) {
    n++;
    const cx = yatayMi ? x + yon * n : x, cy = yatayMi ? y : y + yon * n;
    if (koseBagi(d, cx, cy)) return n;
  }
}

export function nisanBilgisi(durum, x, y, eksen) {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x > G || y < 0 || y > Y) {
    return { gecerli: false, neden: 'tahta-disi', eksi: 0, arti: 0 };
  }
  if (durum.bitti) return { gecerli: false, neden: 'bolum-bitti', eksi: 0, arti: 0 };
  if (durum.kesim) return { gecerli: false, neden: 'kesim-suruyor', eksi: 0, arti: 0 };
  if (durum.kalan <= 0) return { gecerli: false, neden: 'hak-yok', eksi: 0, arti: 0 };
  const ym = eksen === 'y';
  const eksi = azamiBoy(durum, x, y, ym, -1), arti = azamiBoy(durum, x, y, ym, 1);
  if (eksi + arti === 0) return { gecerli: false, neden: 'yer-yok', eksi, arti };
  for (let i = 0; i < durum.topSayisi; i++) {
    const dx = durum.tx[i] - x, dy = durum.ty[i] - y;
    if (dx * dx + dy * dy <= durum.tr[i] * durum.tr[i]) return { gecerli: false, neden: 'top-ustunde', eksi, arti };
  }
  return { gecerli: true, neden: '', eksi, arti };
}

function duvarIsle(d, x, y, ym, yon, boy, tur) {
  for (let i = 0; i < boy; i++) {
    if (ym) d.yatay[y * G + (yon > 0 ? x + i : x - 1 - i)] = tur;
    else d.dikey[(yon > 0 ? y + i : y - 1 - i) * DG + x] = tur;
  }
  d.duvarlar.push({ x, y, eksen: ym ? 'y' : 'd', yon, boy, tur });
}

// Köşeye değen bırakılmış yarım duvarları, doğrultuları boyunca sağlam duvara çevirir. Çevrilen tuğla sayısını döner.
function yarimiSaglamYap(d, cx, cy) {
  let n = 0;
  for (let x = cx - 1; x >= 0 && d.yatay[cy * G + x] === KENAR_YARIM; x--) { d.yatay[cy * G + x] = KENAR_SAGLAM; n++; }
  for (let x = cx; x < G && d.yatay[cy * G + x] === KENAR_YARIM; x++) { d.yatay[cy * G + x] = KENAR_SAGLAM; n++; }
  for (let y = cy - 1; y >= 0 && d.dikey[y * DG + cx] === KENAR_YARIM; y--) { d.dikey[y * DG + cx] = KENAR_SAGLAM; n++; }
  for (let y = cy; y < Y && d.dikey[y * DG + cx] === KENAR_YARIM; y++) { d.dikey[y * DG + cx] = KENAR_SAGLAM; n++; }
  return n;
}

const _oda = new Int16Array(G * Y);
const _yigin = new Int16Array(G * Y);
// Açık alanı odalara ayırır. Dönen dizi paylaşılan tampondur, hemen okunmalıdır.
function odalariBul(d) {
  const h = d.hucre;
  _oda.fill(-1);
  let sayi = 0;
  for (let b = 0; b < G * Y; b++) {
    if (h[b] !== 0 || _oda[b] !== -1) continue;
    let ust = 0; _yigin[ust++] = b; _oda[b] = sayi;
    while (ust > 0) {
      const c = _yigin[--ust], cx = c % G, cy = (c - cx) / G;
      if (cx > 0 && _oda[c - 1] === -1 && h[c - 1] === 0 && d.dikey[cy * DG + cx] === 0) { _oda[c - 1] = sayi; _yigin[ust++] = c - 1; }
      if (cx < G - 1 && _oda[c + 1] === -1 && h[c + 1] === 0 && d.dikey[cy * DG + cx + 1] === 0) { _oda[c + 1] = sayi; _yigin[ust++] = c + 1; }
      if (cy > 0 && _oda[c - G] === -1 && h[c - G] === 0 && d.yatay[cy * G + cx] === 0) { _oda[c - G] = sayi; _yigin[ust++] = c - G; }
      if (cy < Y - 1 && _oda[c + G] === -1 && h[c + G] === 0 && d.yatay[(cy + 1) * G + cx] === 0) { _oda[c + G] = sayi; _yigin[ust++] = c + G; }
    }
    sayi++;
  }
  return sayi;
}

export function odalar(durum) {
  const sayi = odalariBul(durum);
  const toplu = new Array(sayi).fill(0), alan = new Array(sayi).fill(0);
  for (let i = 0; i < G * Y; i++) if (_oda[i] >= 0) alan[_oda[i]]++;
  for (let i = 0; i < durum.topSayisi; i++) toplu[_oda[Math.floor(durum.ty[i]) * G + Math.floor(durum.tx[i])]]++;
  return { oda: _oda.slice(), sayi, alan, toplu };
}

const _toplu = new Uint8Array(G * Y);
function kapat(d, olaylar) {
  const sayi = odalariBul(d);
  _toplu.fill(0, 0, sayi);
  for (let i = 0; i < d.topSayisi; i++) {
    const o = _oda[Math.floor(d.ty[i]) * G + Math.floor(d.tx[i])];
    if (o >= 0) _toplu[o] = 1;
  }
  let yeni = 0;
  const hucreler = olaylar ? [] : null;
  for (let i = 0; i < G * Y; i++) {
    const o = _oda[i];
    if (o >= 0 && !_toplu[o]) { d.hucre[i] = HUCRE_DOLU; yeni++; if (hucreler) hucreler.push(i); }
  }
  if (yeni > 0) {
    d.dolu += yeni;
    if (olaylar) olaylar.push({ tur: 'kapandi', hucre: yeni, yuzdeArtisi: yeni * 100 / d.acikAlan, hucreler });
    if (!d.hedefBildirildi && d.dolu * 100 >= d.hedef * d.acikAlan) {
      d.hedefBildirildi = true;
      if (olaylar) olaylar.push({ tur: 'hedef', yuzde: d.dolu * 100 / d.acikAlan });
    }
  }
  return yeni;
}

function eksenDuzelt(d, i) {
  const s = d.thiz[i], m = EN_AZ_EKSEN * s;
  let vx = d.tvx[i], vy = d.tvy[i];
  if (vx < m && vx > -m) {
    vx = vx < 0 ? -m : m;
    vy = (vy < 0 ? -1 : 1) * Math.sqrt(s * s - vx * vx);
  } else if (vy < m && vy > -m) {
    vy = vy < 0 ? -m : m;
    vx = (vx < 0 ? -1 : 1) * Math.sqrt(s * s - vy * vy);
  } else return;
  d.tvx[i] = vx; d.tvy[i] = vy;
}

// Topu (px,py) noktasından sektirir ve dışarı iter.
function sektir(d, i, px, py, uzaklik2, itme = true) {
  const r = d.tr[i];
  let nx, ny;
  const u = Math.sqrt(uzaklik2);
  if (u > 1e-9) { nx = (d.tx[i] - px) / u; ny = (d.ty[i] - py) / u; }
  else { const s = d.thiz[i]; nx = -d.tvx[i] / s; ny = -d.tvy[i] / s; }
  const nokta = d.tvx[i] * nx + d.tvy[i] * ny;
  let sekti = false;
  if (nokta < 0) {
    d.tvx[i] -= 2 * nokta * nx; d.tvy[i] -= 2 * nokta * ny;
    if (nx !== 0 && ny !== 0) eksenDuzelt(d, i);
    sekti = true;
  }
  if (itme) { d.tx[i] = px + nx * r; d.ty[i] = py + ny * r; }
  return sekti;
}

function topIlerlet(d, i, olaylar) {
  const r = d.tr[i], r2 = r * r;
  d.tx[i] += d.tvx[i] * DT; d.ty[i] += d.tvy[i] * DT;
  for (let tur = 0; tur < 4; tur++) {
    const bx = d.tx[i], by = d.ty[i];
    let en = r2, px = 0, py = 0, var_ = false;
    let x0 = Math.floor(bx - r), x1 = Math.floor(bx + r), y0 = Math.floor(by - r), y1 = Math.floor(by + r);
    if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0;
    const xs = x1 > G - 1 ? G - 1 : x1, ys = y1 > Y - 1 ? Y - 1 : y1;
    const xk = x1 + 1 > G ? G : x1 + 1, yk = y1 + 1 > Y ? Y : y1 + 1;
    // yatay kenarlar: satır çizgisi yy, hücre sütunu xx
    for (let yy = y0; yy <= yk; yy++) {
      const dy = by - yy; if (dy * dy >= en) continue;
      for (let xx = x0; xx <= xs; xx++) {
        if (d.yatay[yy * G + xx] === 0) continue;
        const cx = bx < xx ? xx : bx > xx + 1 ? xx + 1 : bx, dx = bx - cx, u = dx * dx + dy * dy;
        if (u < en) { en = u; px = cx; py = yy; var_ = true; }
      }
    }
    for (let xx = x0; xx <= xk; xx++) {
      const dx = bx - xx; if (dx * dx >= en) continue;
      for (let yy = y0; yy <= ys; yy++) {
        if (d.dikey[yy * DG + xx] === 0) continue;
        const cy = by < yy ? yy : by > yy + 1 ? yy + 1 : by, dy = by - cy, u = dx * dx + dy * dy;
        if (u < en) { en = u; px = xx; py = cy; var_ = true; }
      }
    }
    if (!var_) break;
    if (sektir(d, i, px, py, en) && olaylar) olaylar.push({ tur: 'sekme', top: i, x: px, y: py });
  }
}

// Islak duvar tek doğru parçasıdır: başlangıçtan eksi yöne yu[0], artı yöne yu[1] kadar.
// Topun merkezine en yakın noktayı _p içine yazar, uzaklığın karesini döner.
function islakUzaklik2(d, k, i) {
  const e = k.yu[0] / d.tuglaAdim, a = k.yu[1] / d.tuglaAdim;
  let px, py;
  if (k.ym) {
    const bx = d.tx[i], x0 = k.x - e, x1 = k.x + a;
    px = bx < x0 ? x0 : bx > x1 ? x1 : bx; py = k.y;
  } else {
    const by = d.ty[i], y0 = k.y - e, y1 = k.y + a;
    py = by < y0 ? y0 : by > y1 ? y1 : by; px = k.x;
  }
  _p[0] = px; _p[1] = py;
  const dx = d.tx[i] - px, dy = d.ty[i] - py;
  return dx * dx + dy * dy;
}
const _p = new Float64Array(2);

function kesimBitir(d, olaylar) {
  const k = d.kesim;
  d.kesim = null;
  if (k.dayandi && !k.yikildi) d.sayac.dayananKesim++;
  if (olaylar) olaylar.push({ tur: 'kesimBitti', kazanc: (d.dolu - k.baslangicDolu) * 100 / d.acikAlan, yuzde: d.dolu * 100 / d.acikAlan, kalan: d.kalan, adim: k.adim });
  if (d.kalan <= 0) {
    d.bitti = true; d.gecildi = d.dolu * 100 >= d.hedef * d.acikAlan;
    if (olaylar) olaylar.push({ tur: 'bolumBitti', gecildi: d.gecildi });
  }
}

function baslatIc(d, x, y, eksen, olaylar) {
  if (!nisanBilgisi(d, x, y, eksen).gecerli) return false;
  const ym = eksen === 'y';
  const onceki = d.onceki_ ?? null;
  d.kalan--; d.sayac.kesim++;
  d.kesim = {
    x, y, eksen, ym, adim: 0,
    yd: [orulebilir(d, x, y, ym, -1) ? YARI_BUYUYOR : YARI_YOK, orulebilir(d, x, y, ym, 1) ? YARI_BUYUYOR : YARI_YOK],
    yu: [0, 0], yb: [false, false], yarimBag: (koseBagi(d, x, y) & 2) !== 0, baslangicDolu: d.dolu, dayandi: false, yikildi: false, onceki,
  };
  if (olaylar) olaylar.push({ tur: 'kesimBasladi', x, y, eksen });
  return true;
}

// Islak duvarı kurutur: dayanmış yarılar sağlam duvar, büyüyen yarılar tam tuğla boyunda yarım duvar olur.
function kurut(d, olaylar) {
  const k = d.kesim;
  let degisti = false;
  for (let j = 0; j < 2; j++) {
    const yon = j === 0 ? -1 : 1;
    if (k.yd[j] === YARI_DAYANDI) {
      const boy = k.yu[j] / d.tuglaAdim;
      duvarIsle(d, k.x, k.y, k.ym, yon, boy, KENAR_SAGLAM);
      if (k.yb[j]) { d.sayac.dayanma++; k.dayandi = true; }
      if (olaylar) olaylar.push({ tur: 'saglamlasti', yari: j, uzunluk: boy, x: k.ym ? k.x + yon * boy : k.x, y: k.ym ? k.y : k.y + yon * boy, yarimaDayandi: k.yb[j] });
      degisti = true;
    } else if (k.yd[j] === YARI_BUYUYOR) {
      const boy = Math.floor(k.yu[j] / d.tuglaAdim);
      k.yd[j] = YARI_YARIM;
      if (boy > 0) { duvarIsle(d, k.x, k.y, k.ym, yon, boy, KENAR_YARIM); d.sayac.yarim++; degisti = true; }
      if (olaylar) olaylar.push({ tur: 'birakildi', yari: j, uzunluk: boy, x: k.ym ? k.x + yon * boy : k.x, y: k.ym ? k.y : k.y + yon * boy });
    }
  }
  const yeni = degisti ? kapat(d, olaylar) : 0;
  // Onarım: kesim bırakılmış bir yarım duvara bağlanıp alan kapattıysa hak geri gelir, yarım duvar sağlamlaşır.
  if (yeni > 0 && d.onarimAcik) {
    let onarildi = 0;
    if (k.yarimBag) onarildi += yarimiSaglamYap(d, k.x, k.y);
    for (let j = 0; j < 2; j++) {
      if (k.yd[j] !== YARI_DAYANDI || !k.yb[j]) continue;
      const boy = k.yu[j] / d.tuglaAdim, yon = j === 0 ? -1 : 1;
      onarildi += yarimiSaglamYap(d, k.ym ? k.x + yon * boy : k.x, k.ym ? k.y : k.y + yon * boy);
    }
    if (onarildi > 0) {
      d.kalan++; d.sayac.onarim++;
      if (olaylar) olaylar.push({ tur: 'onarim', tugla: onarildi, kalan: d.kalan });
    }
  }
  kesimBitir(d, olaylar);
}

// Bir benzetim adımı. Kesim yoksa hiçbir şey yapmaz. Kesim bittiyse false döner.
function adimIc(d, olaylar) {
  const k = d.kesim;
  if (!k) return false;
  const n = d.topSayisi;
  for (let i = 0; i < n; i++) topIlerlet(d, i, olaylar);
  d.adimToplam++; k.adim++;
  let buyuyen = 0;
  for (let j = 0; j < 2; j++) if (k.yd[j] === YARI_BUYUYOR) k.yu[j]++;
  // Islak duvarın tamamı kırılgandır: dayanmış yarı da kesim bitene kadar ıslaktır.
  for (let i = 0; i < n; i++) {
    const u = islakUzaklik2(d, k, i);
    if (u < d.tr[i] * d.tr[i]) {
      sektir(d, i, _p[0], _p[1], u, false); // duvar yok olur, topu itmek gerekmez
      d.sayac.yikilan++; k.yikildi = true;
      if (olaylar) olaylar.push({ tur: 'yikildi', top: i, x: _p[0], y: _p[1], uzunluklar: [k.yu[0] / d.tuglaAdim, k.yu[1] / d.tuglaAdim] });
      k.yd[0] = k.yd[1] = YARI_YIKILDI; k.yu[0] = k.yu[1] = 0;
      kesimBitir(d, olaylar);
      return false;
    }
  }
  for (let j = 0; j < 2; j++) {
    if (k.yd[j] !== YARI_BUYUYOR) continue;
    if (k.yu[j] % d.tuglaAdim === 0) {
      const boy = k.yu[j] / d.tuglaAdim, yon = j === 0 ? -1 : 1;
      const cx = k.ym ? k.x + yon * boy : k.x, cy = k.ym ? k.y : k.y + yon * boy;
      const bag = koseBagi(d, cx, cy);
      if (bag) {
        k.yd[j] = YARI_DAYANDI; k.yb[j] = (bag & 2) !== 0;
        if (olaylar) olaylar.push({ tur: 'dayandi', yari: j, x: cx, y: cy, uzunluk: boy, yarimaDayandi: k.yb[j] });
        continue;
      }
    }
    buyuyen++;
  }
  if (buyuyen === 0) { kurut(d, olaylar); return false; }
  return true;
}

function birakIc(d, olaylar) {
  if (!d.kesim) return;
  kurut(d, olaylar);
}

// ---------- dışa açılan saf işlevler ----------
export function kesimBaslat(durum, x, y, eksen) {
  const n = nisanBilgisi(durum, x, y, eksen);
  if (!n.gecerli) return { durum, olaylar: [{ tur: 'gecersiz', neden: n.neden }] };
  const d = kopya(durum), olaylar = [];
  d.onceki_ = durum;
  baslatIc(d, x, y, eksen, olaylar);
  delete d.onceki_;
  return { durum: d, olaylar };
}

export function ilerlet(durum, adimSayisi) {
  if (!durum.kesim || adimSayisi <= 0) return { durum, olaylar: [] };
  const d = kopya(durum), olaylar = [];
  for (let i = 0; i < adimSayisi; i++) if (!adimIc(d, olaylar)) break;
  return { durum: d, olaylar };
}

export function birak(durum) {
  if (!durum.kesim) return { durum, olaylar: [] };
  const d = kopya(durum), olaylar = [];
  birakIc(d, olaylar);
  return { durum: d, olaylar };
}

// Kesinti: sekme değişimi, odak kaybı, dokunma iptali. Kesim hiç olmamış sayılır.
export function iptal(durum) {
  if (!durum.kesim || !durum.kesim.onceki) return { durum, olaylar: [{ tur: 'iptal', geriAlindi: false }] };
  return { durum: durum.kesim.onceki, olaylar: [{ tur: 'iptal', geriAlindi: true }] };
}

export function bitir(durum) {
  if (durum.bitti || durum.kesim || durum.dolu * 100 < durum.hedef * durum.acikAlan) return { durum, olaylar: [] };
  const d = kopya(durum);
  d.bitti = true; d.gecildi = true;
  return { durum: d, olaylar: [{ tur: 'bolumBitti', gecildi: true }] };
}

// Hamle: { x, y, eksen: "y" | "d", adim }. "adim" tutma süresidir (1/120 sn).
export function hamleUygula(durum, hamle) {
  const n = nisanBilgisi(durum, hamle.x, hamle.y, hamle.eksen);
  if (!n.gecerli) return { durum, olaylar: [{ tur: 'gecersiz', neden: n.neden }] };
  const d = kopya(durum), olaylar = [];
  d.onceki_ = durum;
  baslatIc(d, hamle.x, hamle.y, hamle.eksen, olaylar);
  delete d.onceki_;
  for (let i = 0; i < hamle.adim; i++) if (!adimIc(d, olaylar)) break;
  if (d.kesim) birakIc(d, olaylar);
  return { durum: d, olaylar };
}

export function yenidenOynat(tanim, hamleler) {
  let d = durumKur(tanim);
  for (const h of hamleler) {
    if (h.bitir) d = bitir(d).durum;
    else d = hamleUygula(d, h).durum;
  }
  return d;
}

export function yuzde(durum) { return durum.dolu * 100 / durum.acikAlan; }

export function hedefTamam(durum) { return durum.dolu * 100 >= durum.hedef * durum.acikAlan; }

export function puan(durum) {
  return Math.round(yuzde(durum) * 10) + (hedefTamam(durum) ? durum.kalan * KESIM_PUANI : 0);
}

export function tugla(durum) {
  const y = yuzde(durum);
  if (y < durum.hedef) return 0;
  if (y >= durum.hedef + TUGLA_ESIK[2]) return 3;
  if (y >= durum.hedef + TUGLA_ESIK[1]) return 2;
  return 1;
}

// Islak duvarın yüzeyine "mesafe" hücreden yakın olan topların sıra numaraları.
export function tehlikedekiToplar(durum, mesafe = 2) {
  const k = durum.kesim, cikti = [];
  if (!k) return cikti;
  for (let i = 0; i < durum.topSayisi; i++) {
    const m = durum.tr[i] + mesafe;
    if (islakUzaklik2(durum, k, i) < m * m) cikti.push(i);
  }
  return cikti;
}

// Her topun, yalnız kalıcı duvarlara göre, "sure" saniyelik yolu. Saniyede 20 nokta.
export function yolIzi(durum, sure = 1) {
  const d = kopya(durum);
  d.kesim = null;
  const adim = Math.round(sure * ADIM_HZ), cikti = [];
  for (let i = 0; i < d.topSayisi; i++) {
    const iz = [{ x: d.tx[i], y: d.ty[i] }];
    for (let a = 1; a <= adim; a++) {
      topIlerlet(d, i, null);
      if (a % 6 === 0) iz.push({ x: d.tx[i], y: d.ty[i] });
    }
    cikti.push(iz);
  }
  return cikti;
}

export function toplar(durum) {
  const c = [];
  for (let i = 0; i < durum.topSayisi; i++) {
    c.push({ tur: TUR_ADI[durum.ttur[i]], x: durum.tx[i], y: durum.ty[i], vx: durum.tvx[i], vy: durum.tvy[i], r: durum.tr[i] });
  }
  return c;
}

// Büyüyen kesimin çizim için anlık hali.
export function kesimGorunumu(durum) {
  const k = durum.kesim;
  if (!k) return null;
  return { x: k.x, y: k.y, eksen: k.eksen, adim: k.adim, yarilar: [0, 1].map((j) => ({ durum: k.yd[j], uzunluk: k.yu[j] / durum.tuglaAdim })) };
}

const _f8 = new Float64Array(1), _u8 = new Uint8Array(_f8.buffer);
export function ozet(durum) {
  let a = 2166136261, b = 0x9747b28c;
  const kat = (v) => { a ^= v; a = Math.imul(a, 16777619); b = Math.imul(b ^ v, 0x5bd1e995); b ^= b >>> 13; };
  const dizi = (u) => { for (let i = 0; i < u.length; i++) kat(u[i]); };
  const sayi = (v) => { _f8[0] = v; for (let i = 0; i < 8; i++) kat(_u8[i]); };
  dizi(durum.hucre); dizi(durum.yatay); dizi(durum.dikey);
  for (let i = 0; i < durum.topSayisi; i++) { sayi(durum.tx[i]); sayi(durum.ty[i]); sayi(durum.tvx[i]); sayi(durum.tvy[i]); }
  sayi(durum.kalan); sayi(durum.dolu); sayi(durum.adimToplam); kat(durum.bitti ? 1 : 0); kat(durum.gecildi ? 1 : 0);
  const k = durum.kesim;
  if (k) { kat(255); sayi(k.x); sayi(k.y); kat(k.ym ? 1 : 0); sayi(k.adim); kat(k.yd[0]); kat(k.yd[1]); sayi(k.yu[0]); sayi(k.yu[1]); }
  return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
}

// Değişmez denetimi. Boş dizi dönerse durum sağlamdır.
export function denetle(durum) {
  const h = [];
  let dolu = 0;
  for (let i = 0; i < G * Y; i++) if (durum.hucre[i] === HUCRE_DOLU) dolu++;
  if (dolu !== durum.dolu) h.push('dolu sayacı tutmuyor');
  for (let i = 0; i < durum.topSayisi; i++) {
    const x = durum.tx[i], y = durum.ty[i], r = durum.tr[i];
    if (!(x > 0 && x < G && y > 0 && y < Y)) { h.push(`top ${i} tahta dışında`); continue; }
    if (durum.hucre[Math.floor(y) * G + Math.floor(x)] !== HUCRE_ACIK) h.push(`top ${i} kapalı alanda`);
    const v = Math.sqrt(durum.tvx[i] * durum.tvx[i] + durum.tvy[i] * durum.tvy[i]);
    if (!(Math.abs(v - durum.thiz[i]) < 1e-6 * durum.thiz[i])) h.push(`top ${i} hızı bozuldu`);
    let en = Infinity;
    for (let yy = Math.max(0, Math.floor(y - r) - 1); yy <= Math.min(Y, Math.floor(y + r) + 2); yy++) {
      for (let xx = Math.max(0, Math.floor(x - r) - 1); xx <= Math.min(G, Math.floor(x + r) + 2); xx++) {
        if (xx < G && durum.yatay[yy * G + xx]) { const cx = Math.min(Math.max(x, xx), xx + 1); en = Math.min(en, Math.hypot(x - cx, y - yy)); }
        if (yy < Y && durum.dikey[yy * DG + xx]) { const cy = Math.min(Math.max(y, yy), yy + 1); en = Math.min(en, Math.hypot(x - xx, y - cy)); }
      }
    }
    if (en < r - 0.08) h.push(`top ${i} duvarın içinde (${en.toFixed(3)} < ${r})`);
  }
  return h;
}

// Botlar ve ölçüm için değiştiren iç işlevler. Arayüz bunları kullanmaz.
export const ic = { kopya, baslatIc, adimIc, birakIc, kapat, azamiBoy, orulebilir, koseBagi, duvarIsle, odalariBul, odaTamponu: _oda, islakUzaklik2, islakNokta: _p };
