// Kor Sekmesi: saf duvar üreteci. Aynı tohum ve duvar numarası aynı duvarı verir.
import { rastgele, karistir } from './rastgele.mjs';
import { S, BOS, KABUK, OZ, CATLAK, AYNA, GUC, TUM_GUCLER, atisDene, bosDuvar } from './fizik.mjs';

export const KALIPLAR = Object.freeze(['sutun', 'capraz', 'perde', 'ada', 'koridor', 'ayna-kose', 'kayan-kat', 'karisik']);

/** Günün Duvarı'nda beş duvarın zorluk karşılığı. */
export const GUNLUK_SEVIYE = Object.freeze([2, 4, 6, 8, 10]);
export const seviye = (mod, duvarNo) => (mod === 'gunluk' ? GUNLUK_SEVIYE[Math.min(duvarNo, 5) - 1] : duvarNo);

/** Duvardaki öz sayısı: D1 4, D2 5, D3 6, sonra her iki duvarda +1, tavan 14. */
export function ozHedefi(sv) {
  if (sv <= 1) return 4;
  if (sv === 2) return 5;
  return Math.min(14, 6 + Math.floor((sv - 3) / 2));
}

const C = 8, RS = 9;
// Dört güç ilk beş duvarda sırayla gelir. Ölçüm: ortanca koşu hepsini görsün diye (OLCUM.md, 11. hedef).
const AC = Object.freeze({ GUC: 2, KALIN: 4, KAYAN: 6, AYNA: 8, CATLAK: 10 });
const GUC_AC = Object.freeze({ [GUC.GENIS]: 2, [GUC.IKIZ]: 3, [GUC.AGIR]: 4, [GUC.ARTI]: 5 });
const GUC_OGRETI = Object.freeze({ 2: GUC.GENIS, 3: GUC.IKIZ, 4: GUC.AGIR, 5: GUC.ARTI });
// İlk 12 duvar: her biri bir öğe ya da dizilim tanıtır.
const OGRETI = Object.freeze({
  1: 'sutun', 2: 'perde', 3: 'ada', 4: 'ikiz-sutun', 5: 'sutun', 6: 'kayan-kat',
  7: 'capraz', 8: 'ayna-kose', 9: 'koridor', 10: 'ada', 11: 'karisik', 12: 'karisik',
});

class Izgara {
  constructor() { this.w = bosDuvar(); this.oz = 0; }
  ic(r, c) { return r >= 0 && r < RS && c >= 0 && c < C; }
  bos(r, c) { return this.ic(r, c) && this.w.tur[r * C + c] === BOS; }
  tur(r, c) { return this.ic(r, c) ? this.w.tur[r * C + c] : -1; }
  oz_(r, c) { if (!this.bos(r, c)) return false; this.w.tur[r * C + c] = OZ; this.oz++; return true; }
  kabuk(r, c, kat = 1) { if (!this.bos(r, c)) return false; this.w.tur[r * C + c] = KABUK; this.w.kat[r * C + c] = kat; return true; }
  ayna(r, c) { if (!this.bos(r, c)) return false; this.w.tur[r * C + c] = AYNA; return true; }
}

// ---------- kalıplar: her biri en çok n öz koyar ----------

function sutun(z, g, n, ayar = {}) {
  const adet = ayar.adet ?? (n <= 5 ? 1 : n <= 10 ? 2 : 3);
  const sutunlar = [];
  const aday = [0, 1, 2, 3, 4, 5, 6, 7];
  while (sutunlar.length < adet && aday.length) {
    const c = aday.splice(z.tam(aday.length), 1)[0];
    sutunlar.push(c);
  }
  let kalan = n;
  sutunlar.forEach((c, k) => {
    const h = Math.min(6, Math.ceil(kalan / (sutunlar.length - k)));
    const r0 = z.aralik(0, Math.min(2, RS - 2 - h));
    let son = r0;
    for (let r = r0; r < r0 + h && kalan > 0; r++) if (g.oz_(r, c)) { kalan--; son = r; }
    g.kabuk(son + 1, c);
    if (z.olasi(0.6)) g.kabuk(son + 1, c - 1);
    if (z.olasi(0.6)) g.kabuk(son + 1, c + 1);
  });
}

function capraz(z, g, n) {
  const yon = z.olasi(0.5) ? 1 : -1;
  const egim = z.olasi(0.35) ? 1 : 2; // 1: her satırda bir sütun kayar. 2: iki satırda bir.
  let kalan = n, hat = 0;
  while (kalan > 0 && hat < 3) {
    const uz = Math.min(kalan, egim === 1 ? 7 : 8);
    const genis = Math.ceil(uz / egim);
    const c0 = yon === 1 ? z.aralik(0, Math.max(0, C - genis - hat * 2)) + hat * 2 : C - 1 - z.aralik(0, Math.max(0, C - genis - hat * 2)) - hat * 2;
    const r0 = z.aralik(0, Math.max(0, RS - 1 - uz));
    for (let i = 0; i < uz && kalan > 0; i++) {
      const r = r0 + i, c = c0 + yon * Math.floor(i / egim);
      if (g.oz_(r, c)) { kalan--; if (z.olasi(0.3)) g.kabuk(r + 2, c); }
    }
    hat++;
  }
}

function perde(z, g, n) {
  const gen = n <= 6 ? 2 : n <= 9 ? 3 : 4;
  const c0 = z.aralik(0, C - gen);
  const r0 = z.aralik(0, 1);
  let kalan = n, alt = r0;
  for (let c = c0; c < c0 + gen; c++) {
    const h = Math.ceil(kalan / (c0 + gen - c));
    for (let r = r0; r < r0 + h && kalan > 0; r++) if (g.oz_(r, c)) { kalan--; alt = Math.max(alt, r); }
  }
  const pr = Math.min(RS - 1, alt + 2);
  const bosluk = z.olasi(0.35) ? z.aralik(0, C - 1) : -1;
  for (let c = 0; c < C; c++) if (c !== bosluk && (c >= c0 - 1 && c <= c0 + gen || z.olasi(0.5))) g.kabuk(pr, c);
}

function ada(z, g, n) {
  const adet = n <= 6 ? 1 : n <= 10 ? 2 : 3;
  const yuva = adet === 1 ? [z.aralik(1, 5)] : adet === 2 ? [z.aralik(0, 2), z.aralik(4, 6)] : [0, 3, 6];
  let kalan = n;
  yuva.forEach((c0, k) => {
    const pay = Math.ceil(kalan / (yuva.length - k));
    const h = Math.ceil(pay / 2);
    const r0 = z.aralik(0, Math.max(0, Math.min(3, RS - 2 - h)));
    let konan = 0;
    for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + 2; c++) if (konan < pay && g.oz_(r, c)) { konan++; }
    kalan -= konan;
    g.kabuk(r0 + h, c0); g.kabuk(r0 + h, c0 + 1);
    if (z.olasi(0.5)) g.kabuk(r0 + h - 1, c0 - 1);
    if (z.olasi(0.5)) g.kabuk(r0 + h - 1, c0 + 2);
  });
}

function koridor(z, g, n) {
  // Öz sütununun iki yanı kabuk duvardır. Yalnız tam alttan gelen atış işler.
  const adet = n <= 6 ? 1 : 2;
  const c1 = z.aralik(1, adet === 1 ? 6 : 2), c2 = z.aralik(5, 6);
  const sutunlar = adet === 1 ? [c1] : [c1, c2];
  let kalan = n;
  sutunlar.forEach((c, k) => {
    const h = Math.min(7, Math.ceil(kalan / (sutunlar.length - k)));
    const r0 = z.aralik(0, Math.max(0, RS - 1 - h));
    for (let r = r0; r < r0 + h && kalan > 0; r++) {
      if (g.oz_(r, c)) kalan--;
      if (r >= r0 + h - 3) { g.kabuk(r, c - 1); g.kabuk(r, c + 1); }
    }
  });
}

function aynaKose(z, g, n) {
  sutun(z, g, n, { adet: n <= 6 ? 2 : 3 });
  // Ayna bloklar bazı sütunların altını kapatır. Atış yandan ya da yansımayla gelir.
  let konan = 0;
  for (let dene = 0; dene < 12 && konan < 2; dene++) {
    const c = z.aralik(0, C - 1), r = z.aralik(6, 8);
    let ustuOz = false;
    for (let k = 0; k < r; k++) if (g.tur(k, c) === OZ) ustuOz = true;
    if (g.ayna(r, c)) { konan++; if (!ustuOz && z.olasi(0.5)) g.ayna(r, c + (c < 4 ? 1 : -1)); }
  }
  if (konan === 0) g.ayna(8, 0) || g.ayna(8, 7) || g.ayna(7, 3);
}

function kayanKat(z, g, n) {
  (z.olasi(0.5) ? sutun : ada)(z, g, n);
  // Özlerin altında boş bir satır bulun ve kayan kabuk sırası koyun.
  let r = RS - 1;
  for (let k = RS - 1; k >= 0; k--) { let dolu = false; for (let c = 0; c < C; c++) if (g.tur(k, c) !== BOS) dolu = true; if (dolu) break; r = k; }
  r = Math.min(RS - 1, r + (r < RS - 1 && z.olasi(0.5) ? 1 : 0));
  const uz = z.aralik(4, 5), c0 = z.aralik(0, C - uz);
  for (let c = c0; c < c0 + uz; c++) g.kabuk(r, c);
  g.w.satirV[r] = z.olasi(0.5) ? S.KAYAN_HIZ : -S.KAYAN_HIZ;
}

function ikizSutun(z, g, n) {
  // Ayna simetrik iki sütun: İkiz gücü burada parlar.
  const c = z.aralik(0, 2), h1 = Math.ceil(n / 2), r0 = z.aralik(0, 1);
  let kalan = n;
  for (const cc of [c, C - 1 - c]) {
    const h = Math.min(h1, kalan);
    for (let r = r0; r < r0 + h; r++) if (g.oz_(r, cc)) kalan--;
    g.kabuk(r0 + h, cc);
  }
}

function karisik(z, g, n) {
  const a = z.sec([sutun, capraz, ada, perde]), b = z.sec([sutun, capraz, koridor]);
  const n1 = Math.ceil(n / 2);
  a(z, g, n1);
  b(z, g, n - g.oz);
}

const KALIP_ISLEV = { sutun, capraz, perde, ada, koridor, 'ayna-kose': aynaKose, 'kayan-kat': kayanKat, karisik, 'ikiz-sutun': ikizSutun };

/** Eksik özü var olan özlerin yanına ekler. */
function tamamla(z, g, n) {
  let guard = 0;
  while (g.oz < n && guard++ < 400) {
    const i = z.tam(C * RS), r = (i / C) | 0, c = i % C;
    if (g.w.tur[i] !== OZ && g.oz > 0) continue;
    const [dr, dc] = z.sec([[-1, 0], [1, 0], [0, -1], [0, 1]]);
    if (r + dr <= 7) g.oz_(r + dr, c + dc);
  }
  for (let i = 0; g.oz < n && i < C * RS; i++) g.oz_((i / C) | 0, i % C);
}

function susle(z, g, sv, gucIzin, ogreti) {
  const w = g.w, ozler = [];
  for (let i = 0; i < C * RS; i++) if (w.tur[i] === OZ) ozler.push(i);
  // kalın kabuk
  if (sv >= AC.KALIN) {
    const p = sv === 4 ? 0.5 : 0.3;
    let kalin = 0; const kabuklar = [];
    for (let i = 0; i < C * RS; i++) if (w.tur[i] === KABUK) { kabuklar.push(i); if (z.olasi(p)) { w.kat[i] = 2; kalin++; } }
    if (ogreti && sv === 4 && !kalin && kabuklar.length) w.kat[z.sec(kabuklar)] = 2;
  }
  // ayna blok (ayna köşe dışındaki kalıplarda seyrek)
  if (sv > AC.AYNA && !w.tur.includes(AYNA) && z.olasi(0.25)) g.ayna(z.aralik(5, 8), z.aralik(0, C - 1));
  // güç özü: en üst sıralardan seçilir, bilerek hedeflenir
  if (sv >= AC.GUC) {
    const acik = [];
    for (const k of [GUC.GENIS, GUC.IKIZ, GUC.AGIR, GUC.ARTI]) if (sv >= GUC_AC[k] && gucIzin & (1 << k)) acik.push(k);
    const zorunlu = ogreti ? GUC_OGRETI[sv] ?? 0 : 0;
    const adet = sv >= 13 && z.olasi(0.5) ? 2 : 1;
    const sirali = ozler.slice().sort((a, b) => ((a / C) | 0) - ((b / C) | 0) || a - b);
    // İlk 12 duvarda güç özü üst sıralardadır: uzun atış onu kendiliğinden açar.
    // Sonra herhangi bir özde olabilir: altta durursa önce çevresini delmek gerekir.
    let ust = ogreti ? sirali.slice(0, Math.max(2, Math.ceil(sirali.length / 3))) : sirali;
    if (ogreti) {
      // Öğreten duvarda güç özü, altında en az iki öz olan sütundadır: dik atış onu sıcak korla deler.
      const sutunAlti = (i) => { let n = 0; for (let r = (i / C) | 0; r < RS; r++) if (w.tur[r * C + (i % C)] === OZ) n++; return n; };
      const iyi = ust.filter((i) => sutunAlti(i) >= S.GUC_ISI);
      if (iyi.length) ust = iyi;
    }
    for (let k = 0; k < adet && ust.length && acik.length; k++) {
      const i = ust.splice(z.tam(ust.length), 1)[0];
      let guc = z.sec(acik);
      if (k === 0 && zorunlu && gucIzin & (1 << zorunlu)) guc = zorunlu;
      w.guc[i] = guc;
    }
  }
  // çatlak öz: altı açık, olağan topun değebileceği özlerden
  if (sv >= AC.CATLAK) {
    const acikta = ozler.filter((i) => !w.guc[i] && (i + C >= C * RS || w.tur[i + C] === BOS));
    const havuz = acikta.length ? acikta : ozler.filter((i) => !w.guc[i]);
    const adet = Math.min(havuz.length, z.aralik(1, 2));
    for (let k = 0; k < adet; k++) w.tur[havuz.splice(z.tam(havuz.length), 1)[0]] = CATLAK;
  }
}

// ---------- ideal atış denetimi ----------

const IDEAL_X = Array.from({ length: 25 }, (_, k) => 7 + (k * (360 - 14)) / 24);

/**
 * Kabuklar açılmış sayılır. Açgözlü seçimle duvarı bitiren kor atış sayısını verir.
 * 3 atış yetmezse 4 döner.
 */
export function idealAtisSayisi(w) {
  const A = { tur: w.tur.slice(), kat: w.kat.slice(), guc: new Uint8Array(C * RS), satirOx: new Float64Array(RS), kalanOz: 0, gucSayisi: 0 };
  for (let i = 0; i < C * RS; i++) {
    if (A.tur[i] === KABUK) { A.tur[i] = BOS; A.kat[i] = 0; }
    if (A.tur[i] === OZ || A.tur[i] === CATLAK) A.kalanOz++;
  }
  const hiz = S.HIZ0;
  for (let atis = 1; atis <= 3; atis++) {
    let enIyi = -1, ex = 0, ea = 0;
    for (const x of IDEAL_X) for (let a = -S.NISAN_ACI; a <= S.NISAN_ACI; a += S.NISAN_CENTIK) {
      const s = atisDene(A, x, a, hiz, 0, false);
      if (s.oz > enIyi) { enIyi = s.oz; ex = x; ea = a; }
    }
    atisDene(A, ex, ea, hiz, 0, true);
    if (A.kalanOz === 0) return atis;
  }
  return 4;
}

// ---------- üretim ----------

const DENEME_SINIR = 24;

/**
 * duvarUret(tohum, duvarNo, { mod, gucIzin }) => { tur, kat, guc, satirV, kalip, deneme }
 * En çok 3 ideal kor atışla bitmeyen aday reddedilir ve yeniden üretilir.
 */
const bellek = new Map();
export function duvarUret(tohum, duvarNo, sec = {}) {
  const mod = sec.mod === 'gunluk' ? 'gunluk' : 'kosu';
  const gucIzin = sec.gucIzin ?? TUM_GUCLER;
  const anahtar = `${tohum}|${duvarNo}|${mod}|${gucIzin}`;
  let w = bellek.get(anahtar);
  if (!w) {
    w = uret(tohum, duvarNo, mod, gucIzin);
    if (bellek.size > 512) bellek.clear();
    bellek.set(anahtar, w);
  }
  return { ...w, tur: w.tur.slice(), kat: w.kat.slice(), guc: w.guc.slice(), satirV: w.satirV.slice() };
}

function uret(tohum, duvarNo, mod, gucIzin) {
  const sv = seviye(mod, duvarNo);
  const n = ozHedefi(sv);
  const ogreti = mod === 'kosu' && sv <= 12;
  for (let deneme = 0; deneme <= DENEME_SINIR; deneme++) {
    const z = rastgele(karistir(tohum, duvarNo * 7 + (mod === 'gunluk' ? 100003 : 0), deneme));
    const g = new Izgara();
    let kalip;
    if (deneme === DENEME_SINIR) kalip = 'sutun';
    else if (ogreti) kalip = OGRETI[sv];
    else {
      const havuz = KALIPLAR.filter((k) => (k !== 'ayna-kose' || sv >= AC.AYNA) && (k !== 'kayan-kat' || sv >= AC.KAYAN));
      kalip = z.sec(havuz);
    }
    if (sv === 1) {
      // D1: tek sütunda 4 öz, altında 3 kabuk
      const c = z.aralik(2, 5);
      for (let r = 1; r <= 4; r++) g.oz_(r, c);
      for (let k = -1; k <= 1; k++) g.kabuk(5, c + k);
    } else {
      KALIP_ISLEV[kalip](z, g, n);
      tamamla(z, g, n);
      if (g.oz !== n) continue;
      if (ogreti && sv === 6 && !g.w.satirV.some((v) => v !== 0)) continue;
      susle(z, g, sv, gucIzin, ogreti);
    }
    if (idealAtisSayisi(g.w) > 3) continue;
    g.w.kalip = kalip === 'ikiz-sutun' ? 'sutun' : kalip;
    g.w.deneme = deneme;
    return g.w;
  }
  throw new Error('duvar üretilemedi');
}
