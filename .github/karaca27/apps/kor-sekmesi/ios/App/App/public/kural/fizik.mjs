// Kor Sekmesi: sabitler, çarpışma ve kor top fiziği. Saf, çizimsiz.
// Bu dosya hiçbir modüle bağlı değildir. Üreteç ve kural modülü bunu kullanır.

export const BOS = 0, KABUK = 1, OZ = 2, CATLAK = 3, AYNA = 4;
export const GUC = Object.freeze({ IKIZ: 1, GENIS: 2, AGIR: 3, ARTI: 4 });
export const TUM_GUCLER = (1 << 1) | (1 << 2) | (1 << 3) | (1 << 4);

/** Bütün kural sayıları. Ölçümle ayarlanan değerler ../TASARIM.md ve OLCUM.md içinde açıklanır. */
export const S = Object.freeze({
  ALAN_G: 360, ALAN_Y: 480, ADIM: 1 / 120,
  SUTUN: 8, SATIR: 9, TUGLA_G: 40, TUGLA_Y: 18, ARALIK: 4, UST: 40, KENAR: 6,
  TOP_R: 7, HIZ0: 330, HIZ_ARTIS: 10, HIZ_TAVAN: 450,
  CUBUK_Y: 440, CUBUK_YUK: 10, CUBUK_G0: 64, CUBUK_G_SON: 46, CUBUK_DUVAR_SON: 12,
  CUBUK_ACI: 60, YAKALAMA_PAYI: 7, MIN_DIKEY_ACI: 12, // pay top yarıçapıdır: çubuğa değen top yakalanır
  UCUS_SINIR: 18, // sn. Sonra top dik aşağı döner. Dönüşle birlikte 20 sn altında kalır.
  DONUS_HIZ: 400,
  SEKME_HAKKI: 5, NISAN_ACI: 70, KOR_HIZ_KAT: 1.6, KOR_YANSIMA: 2,
  NISAN_CENTIK: 5, // nişan açısı 5 derecelik çentiklere oturur: 29 açı
  KOR_CEKIRDEK_R: 7, // çekirdek: kabukta söner, aynadan ve duvardan yansır
  KOR_HAR_R: 7, // har: özleri bu yarıçapla eritir. Geniş gücü yalnız harı büyütür
  RAHAT_YAKALAMA_PAYI: 24,
  BASLANGIC_TOP: 6, DUVAR_TOP: 1, UZUN_ATIS_OZ: 8, UZUN_ATIS_TOP: 1, TOP_TAVAN: 8,
  GUNLUK_DUVAR: 5, GUNLUK_TOP: 14, USTA_DUVAR: 12,
  PUAN_KABUK: 5, PUAN_OZ: 10, PUAN_DUVAR: 100, PUAN_TEK_ATIS: 200, TEK_ATIS_OZ: 4,
  KAYAN_HIZ: 20,
  GENIS_KAT: 1.5, GENIS_KOR_KAT: 3, AGIR_HIZ_KAT: 0.75, AGIR_KABUK: 99, ARTI_TAVAN: 1, TASIMA_SINIR: 2,
  GUC_ISI: 3, // güç özü, atışın en az 3. özü olarak delinirse güç verir
  RAHAT_HIZ_KAT: 0.7, RAHAT_CUBUK_KAT: 1.5,
  TAM_YOL_DUVAR: 3, // ilk 3 duvarda nişan çizgisinin ve fırlatış yolunun tamamı görünür
  // Tav: soğuk top özü kırmaz ama ısıtır. Tavlı öz kor atışta zinciri TAV_ADIM kadar ilerletir.
  TAV_KAT: 1, TAV_ADIM: 2,
  // Kor işareti: duvar hedef top sayısında ya da altında biterse 3, hedef + ISARET_IKI_PAY içinde biterse 2, yoksa 1.
  ISARET_UC_PAY: 0, ISARET_IKI_PAY: 1, ISARET_EN_COK: 3,
});

export const DT = S.ADIM, R = S.TOP_R, W = S.ALAN_G;
export const PX = S.TUGLA_G + S.ARALIK, PY = S.TUGLA_Y + S.ARALIK;
export const HUCRE = S.SUTUN * S.SATIR;
export const IZGARA_ALT = S.UST + S.SATIR * PY;
export const RAD = Math.PI / 180;
export const SIN_MIN = Math.sin(S.MIN_DIKEY_ACI * RAD);
export const sinirla = (v, a, b) => (v < a ? a : v > b ? b : v);
export const bit = (g) => 1 << g;
/** Açıyı sınırlar ve en yakın nişan çentiğine oturtur. */
export const centikle = (aci) => { const v = Math.round(sinirla(aci, -S.NISAN_ACI, S.NISAN_ACI) / S.NISAN_CENTIK) * S.NISAN_CENTIK; return v === 0 ? 0 : v; };

export const topHizi = (sv) => Math.min(S.HIZ0 + S.HIZ_ARTIS * (sv - 1), S.HIZ_TAVAN);
export const cubukGenisligi = (sv) => {
  const t = sinirla((sv - 1) / (S.CUBUK_DUVAR_SON - 1), 0, 1);
  return S.CUBUK_G0 + (S.CUBUK_G_SON - S.CUBUK_G0) * t;
};

// ---------- duvar verisi ----------

export function bosDuvar() {
  return {
    tur: new Uint8Array(HUCRE), kat: new Uint8Array(HUCRE), guc: new Uint8Array(HUCRE),
    satirV: new Float64Array(S.SATIR), kalip: 'ozel',
  };
}
export function duvarKoy(w, satir, sutun, tur, kat = 1, guc = 0) {
  const i = satir * S.SUTUN + sutun;
  w.tur[i] = tur; w.kat[i] = tur === KABUK ? kat : 0; w.guc[i] = tur === OZ ? guc : 0;
  return w;
}
// ---------- çarpışma ----------

export const vurI = new Int32Array(8);
/** Dairenin değdiği tuğlaları vurI içine yazar, sayısını döner. */
export function degenler(A, x, y, r) {
  let n = 0;
  if (y - r >= IZGARA_ALT || y + r <= S.UST) return 0;
  let r0 = Math.floor((y - r - S.UST) / PY), r1 = Math.floor((y + r - S.UST) / PY);
  if (r0 < 0) r0 = 0; if (r1 > S.SATIR - 1) r1 = S.SATIR - 1;
  const rr = r * r;
  for (let sr = r0; sr <= r1; sr++) {
    const ox = A.satirOx[sr], by = S.UST + sr * PY;
    let c0 = Math.floor((x - r - S.KENAR - ox) / PX), c1 = Math.floor((x + r - S.KENAR - ox) / PX);
    if (c0 < 0) c0 = 0; if (c1 > S.SUTUN - 1) c1 = S.SUTUN - 1;
    for (let c = c0; c <= c1; c++) {
      const i = sr * S.SUTUN + c;
      if (A.tur[i] === BOS) continue;
      const bx = S.KENAR + c * PX + ox;
      const nx = x < bx ? bx : x > bx + S.TUGLA_G ? bx + S.TUGLA_G : x;
      const ny = y < by ? by : y > by + S.TUGLA_Y ? by + S.TUGLA_Y : y;
      const dx = x - nx, dy = y - ny;
      if (dx * dx + dy * dy < rr && n < 8) vurI[n++] = i;
    }
  }
  return n;
}

const korI = new Int32Array(8);
/** Daire tek bir tuğlaya değiyor mu? */
function deger(A, i, x, y, r) {
  const sr = (i / S.SUTUN) | 0, c = i - sr * S.SUTUN;
  const bx = S.KENAR + c * PX + A.satirOx[sr], by = S.UST + sr * PY;
  const dx = x - (x < bx ? bx : x > bx + S.TUGLA_G ? bx + S.TUGLA_G : x);
  const dy = y - (y < by ? by : y > by + S.TUGLA_Y ? by + S.TUGLA_Y : y);
  return dx * dx + dy * dy < r * r;
}

/** Topu tuğladan yansıtır ve dışarı iter. */
export function yansit(b, A, i, r) {
  const sr = (i / S.SUTUN) | 0, c = i - sr * S.SUTUN;
  const bx = S.KENAR + c * PX + A.satirOx[sr], by = S.UST + sr * PY;
  const nx = sinirla(b.x, bx, bx + S.TUGLA_G), ny = sinirla(b.y, by, by + S.TUGLA_Y);
  const dx = b.x - nx, dy = b.y - ny;
  if (dx === 0 && dy === 0) {
    const sol = b.x - bx, sag = bx + S.TUGLA_G - b.x, ust = b.y - by, alt = by + S.TUGLA_Y - b.y;
    const m = Math.min(sol, sag, ust, alt);
    if (m === alt) { b.y = by + S.TUGLA_Y + r; b.vy = Math.abs(b.vy); }
    else if (m === ust) { b.y = by - r; b.vy = -Math.abs(b.vy); }
    else if (m === sol) { b.x = bx - r; b.vx = -Math.abs(b.vx); }
    else { b.x = bx + S.TUGLA_G + r; b.vx = Math.abs(b.vx); }
  } else if (dx === 0) {
    if (dy < 0) { b.y = by - r; b.vy = -Math.abs(b.vy); } else { b.y = by + S.TUGLA_Y + r; b.vy = Math.abs(b.vy); }
  } else if (dy === 0) {
    if (dx < 0) { b.x = bx - r; b.vx = -Math.abs(b.vx); } else { b.x = bx + S.TUGLA_G + r; b.vx = Math.abs(b.vx); }
  } else {
    const uz = Math.sqrt(dx * dx + dy * dy);
    if (Math.abs(dx) > Math.abs(dy)) b.vx = dx < 0 ? -Math.abs(b.vx) : Math.abs(b.vx);
    else b.vy = dy < 0 ? -Math.abs(b.vy) : Math.abs(b.vy);
    b.x = nx + (dx / uz) * r; b.y = ny + (dy / uz) * r;
  }
}

// ---------- kor atış ----------

function korTopu(x, aci, hiz, rh, agir, tavan) {
  const r = S.KOR_CEKIRDEK_R;
  const a = aci * RAD;
  return { x, y: S.CUBUK_Y - R, vx: hiz * Math.sin(a), vy: -hiz * Math.cos(a), r, rh, yansima: 0, agir, tavan, gecilen: -1, zincir: 0, adet: 0, canli: true, neden: '' };
}

/** Kor söner. neden: 'kabuk', 'tavan', 'yansima' (üçüncü yansıma) ya da 'ocak' (aşağı dönen kor). */
function sondur(b, neden) { b.canli = false; b.neden = neden; }

/** Tek kor topunun tek adımı. A: { tur, kat, guc, satirOx, kalanOz, tav? }. */
export function korAdimi(A, b, sonuc, iz) {
  b.x += b.vx * DT; b.y += b.vy * DT;
  const r = b.r;
  if (b.x < r || b.x > W - r) {
    if (b.yansima >= S.KOR_YANSIMA) { sondur(b, 'yansima'); if (iz) iz.push({ x: b.x, y: b.y, tur: 'yansima-sinir' }); return; }
    if (b.x < r) { b.x = 2 * r - b.x; b.vx = Math.abs(b.vx); } else { b.x = 2 * (W - r) - b.x; b.vx = -Math.abs(b.vx); }
    b.yansima++;
    if (iz) iz.push({ x: b.x, y: b.y, tur: 'yansima' });
  }
  if (b.y < r) {
    if (b.tavan > 0) { b.tavan--; b.y = 2 * r - b.y; b.vy = Math.abs(b.vy); if (iz) iz.push({ x: b.x, y: r, tur: 'yansima' }); }
    else { sondur(b, 'tavan'); if (iz) iz.push({ x: b.x, y: r, tur: 'tavan' }); return; }
  }
  if (b.y > S.CUBUK_Y + 2 * R) { sondur(b, 'ocak'); if (iz) iz.push({ x: b.x, y: b.y, tur: 'asagi' }); return; }
  const n = degenler(A, b.x, b.y, b.rh);
  for (let k = 0; k < n; k++) korI[k] = vurI[k];
  for (let k = 0; k < n; k++) {
    const i = korI[k], tur = A.tur[i];
    if (tur !== OZ && tur !== CATLAK && !deger(A, i, b.x, b.y, r)) continue; // kabuk ve ayna yalnız çekirdeğe değer
    if (tur === OZ || tur === CATLAK) {
      const g = A.guc[i];
      A.tur[i] = BOS;
      if (g) A.gucSayisi--; else A.kalanOz--; // duvarı yalnız güçsüz özler bitirir
      // Her kor kendi ısısını taşır: İkiz atışta iki çizginin zinciri ayrı sayılır.
      // Tavlı öz zinciri TAV_ADIM kadar ilerletir. Puan formülü aynıdır: 10 x zincir.
      const tavli = A.tav ? A.tav[i] > 0 : false;
      if (tavli) { A.tav[i] = 0; sonuc.tav++; }
      sonuc.oz++; b.zincir += tavli ? S.TAV_ADIM : 1; sonuc.puan += S.PUAN_OZ * b.zincir;
      if (b.zincir > sonuc.zincir) sonuc.zincir = b.zincir;
      // uzun: tav payı sayılmadan delinen parça sayısı. Uzun atış ödülü (ek top) buna bakar: top ekonomisi tavla şişmez.
      if (++b.adet > sonuc.uzun) sonuc.uzun = b.adet;
      const sicak = b.zincir >= S.GUC_ISI;
      if (g && sicak && !(sonuc.gucMask & bit(g))) { sonuc.gucMask |= bit(g); sonuc.gucSira = sonuc.gucSira * 8 + g; }
      else if (g && !sicak) sonuc.gucYanan++;
      if (sonuc.olaylar) sonuc.olaylar.push({ tur: 'oz', i, sira: b.zincir, puan: S.PUAN_OZ * b.zincir, guc: sicak ? g : 0, sogukGuc: sicak ? 0 : g, tav: tavli });
      if (iz) { iz.kirilan.push(i); if (g && iz.gucAlan) (sicak ? iz.gucAlan : iz.gucSoguk).push(i); }
      A.guc[i] = 0;
    } else if (tur === KABUK) {
      if (i === b.gecilen) continue;
      A.kat[i]--; sonuc.kabuk++;
      if (A.kat[i] === 0) A.tur[i] = BOS;
      // Ağır kor kabukta sönmez: kabuk da zincire sayılır, öz gibi puan ve ısı verir.
      if (b.agir > 0) { b.zincir++; sonuc.puan += S.PUAN_OZ * b.zincir; if (b.zincir > sonuc.zincir) sonuc.zincir = b.zincir; if (++b.adet > sonuc.uzun) sonuc.uzun = b.adet; } else sonuc.puan += S.PUAN_KABUK;
      if (sonuc.olaylar) sonuc.olaylar.push({ tur: 'kabuk', i, kirildi: A.kat[i] === 0, kor: true, sira: b.agir > 0 ? b.zincir : 0 });
      if (b.agir > 0) { b.agir--; b.gecilen = i; }
      else { sondur(b, 'kabuk'); if (iz) iz.push({ x: b.x, y: b.y, tur: 'kabuk' }); return; }
    } else if (tur === AYNA) {
      if (b.yansima >= S.KOR_YANSIMA) { sondur(b, 'yansima'); if (iz) iz.push({ x: b.x, y: b.y, tur: 'yansima-sinir' }); return; }
      yansit(b, A, i, r);
      b.yansima++;
      if (sonuc.olaylar) sonuc.olaylar.push({ tur: 'ayna', i });
      if (iz) iz.push({ x: b.x, y: b.y, tur: 'yansima' });
    }
  }
}

export function korTakimi(x, aci, hiz, gucler) {
  const r = S.KOR_HAR_R * (gucler & bit(GUC.GENIS) ? S.GENIS_KOR_KAT : 1);
  const agir = gucler & bit(GUC.AGIR) ? S.AGIR_KABUK : 0;
  const tavan = gucler & bit(GUC.ARTI) ? S.ARTI_TAVAN : 0;
  const kh = hiz * S.KOR_HIZ_KAT;
  const takim = [korTopu(x, aci, kh, r, agir, tavan)];
  if (gucler & bit(GUC.IKIZ)) takim.push(korTopu(x, -aci, kh, r, agir, tavan));
  return takim;
}

// ---------- deneme ve önizleme ----------

const G = {
  tur: new Uint8Array(HUCRE), kat: new Uint8Array(HUCRE), guc: new Uint8Array(HUCRE), tav: new Uint8Array(HUCRE),
  satirOx: null, kalanOz: 0, gucSayisi: 0,
};

/**
 * Bir kor atışı durumu değiştirmeden dener.
 * alan: { tur, kat, guc, satirOx, kalanOz, tav? }. Dönen: { oz, puan, kabuk, tav, gucMask, biter, kalanOz, neden }.
 * uygula doğruysa alan değişir.
 */
export function atisDene(alan, x, aci, hiz, gucler = 0, uygula = false, iz = null) {
  let A = alan;
  if (!uygula) {
    G.tur.set(alan.tur); G.kat.set(alan.kat); G.guc.set(alan.guc);
    if (alan.tav) G.tav.set(alan.tav); else G.tav.fill(0);
    G.satirOx = alan.satirOx; G.kalanOz = alan.kalanOz; G.gucSayisi = alan.gucSayisi; A = G;
  }
  const sonuc = { oz: 0, zincir: 0, uzun: 0, puan: 0, kabuk: 0, tav: 0, gucMask: 0, gucSira: 0, gucYanan: 0, biter: false, kalanOz: 0, gucKalan: 0, neden: '' };
  const takim = korTakimi(x, centikle(aci), hiz, gucler);
  if (iz) { iz.push({ x, y: S.CUBUK_Y - R, tur: 'cikis' }); }
  let canli = true;
  while (canli) {
    canli = false;
    for (let k = 0; k < takim.length; k++) {
      const b = takim[k];
      if (b.canli) { korAdimi(A, b, sonuc, k === 0 ? iz : null); if (b.canli) canli = true; }
    }
  }
  sonuc.kalanOz = A.kalanOz; sonuc.biter = A.kalanOz === 0; sonuc.gucKalan = A.gucSayisi;
  sonuc.neden = takim[0].neden;
  return sonuc;
}

