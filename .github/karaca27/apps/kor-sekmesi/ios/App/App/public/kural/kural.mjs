// Kor Sekmesi: saf kural modülü. Çizim, ses, DOM ve saat yoktur.
// Kural: her topun sayılı sekme hakkı vardır. Olağan sekmeler kabuğu açar ve özleri tavlar (ısıtır),
// yalnız son sekme (kor top) özleri deler. Tavlı öz kor atışta zinciri iki adım ilerletir.
// Top her sekmede çubukta durur. Her fırlatış seçilmiş bir atıştır, takip yükü yalnız karşılamadır.
import { duvarUret, seviye, idealAtisSayisi } from './uretec.mjs';
import {
  S, BOS, KABUK, OZ, CATLAK, AYNA, GUC, TUM_GUCLER, DT, R, W, PX, PY, HUCRE, RAD, SIN_MIN,
  sinirla, bit, centikle, vurI, degenler, yansit, korTakimi, korAdimi, atisDene, topHizi, cubukGenisligi,
} from './fizik.mjs';
export {
  S, BOS, KABUK, OZ, CATLAK, AYNA, GUC, TUM_GUCLER, atisDene, centikle, topHizi, cubukGenisligi, bosDuvar, duvarKoy,
} from './fizik.mjs';

/** Kayan sıranın gidebileceği en sol ve en sağ kayma. */
function satirSinir(tur, r) {
  let ilk = -1, son = -1;
  for (let c = 0; c < S.SUTUN; c++) if (tur[r * S.SUTUN + c]) { if (ilk < 0) ilk = c; son = c; }
  if (ilk < 0) return [0, 0];
  return [-ilk * PX, (S.SUTUN - 1 - son) * PX];
}

// ---------- koşu ----------

/** Koşu durumunun şema sürümü. 2: tav, hedef, duvarTop ve isaretler eklendi. */
export const DURUM_SURUM = 2;
const bosAtis = () => ({ oz: 0, zincir: 0, uzun: 0, puan: 0, tav: 0, gucMask: 0, gucSira: 0, gucYanan: 0, kabuk: 0, bas: 0 });

export function yeniKosu(sec = {}) {
  const mod = sec.mod === 'gunluk' ? 'gunluk' : 'kosu';
  const d = {
    surum: DURUM_SURUM, tohum: (sec.tohum ?? 1) >>> 0, mod, rahat: !!sec.rahat,
    akici: !!sec.akici, // yalnız ölçüm karşılaştırması: top durmadan seker. Arayüzde yoktur.
    gucIzin: sec.gucIzin ?? TUM_GUCLER,
    duvarNo: sec.baslangicDuvar ?? 1, puan: 0,
    toplar: mod === 'gunluk' ? S.GUNLUK_TOP : S.BASLANGIC_TOP,
    faz: 'bekle', adimNo: 0, birikim: 0, varis: false,
    cubukX: W / 2 - 14, cubukG: S.CUBUK_G0, nisanAci: 0,
    top: null, kor: [], atis: bosAtis(),
    tasinan: 0, tamamlandi: false, ustaGecildi: false,
    tur: new Uint8Array(HUCRE), kat: new Uint8Array(HUCRE), guc: new Uint8Array(HUCRE),
    // tav: soğuk topun ısıttığı özler. Yalnız koşu durumudur, duvar verisi değildir.
    tav: new Uint8Array(HUCRE),
    // hedef: bu duvarın ideal kor atış sayısı (üreteçten). duvarTop: bu duvarda biten top. isaretler: biten duvarların kor işaretleri.
    hedef: 1, duvarTop: 0, isaretler: [],
    satirOx: new Float64Array(S.SATIR), satirV: new Float64Array(S.SATIR),
    satirMin: new Float64Array(S.SATIR), satirMax: new Float64Array(S.SATIR),
    kalanOz: 0, gucSayisi: 0, kalip: '',
    istat: { atis: 0, atisOz: 0, enUzunAtis: 0, kacan: 0, sekme: 0, enUzunUcus: 0, ucusAdim: 0, nisan: 0, firlatma: 0, tav: 0, enIyiAtisPuan: 0 },
    olaylar: sec.olay === false ? null : [],
    duvarVer: sec.duvarVer ?? null,
  };
  duvarYukle(d);
  yeniTop(d);
  return d;
}

function olay(d, tur, ek) { if (d.olaylar) d.olaylar.push(ek ? { tur, ...ek } : { tur }); }

// ---------- hedef ve kor işareti ----------

const HEDEF_EN_COK = 3;
const hedefBellek = new Map();
/** Duvarın hedef top sayısı: üretecin hesapladığı ideal kor atış sayısı (1 ile 3). Yeni veri değildir. */
function hedefHesapla(d, w) {
  if (d.duvarVer) return Math.min(HEDEF_EN_COK, idealAtisSayisi(w));
  const anahtar = `${d.tohum}|${d.duvarNo}|${d.mod}|${d.gucIzin}`;
  let h = hedefBellek.get(anahtar);
  if (h == null) {
    h = Math.min(HEDEF_EN_COK, idealAtisSayisi(w));
    if (hedefBellek.size > 512) hedefBellek.clear();
    hedefBellek.set(anahtar, h);
  }
  return h;
}
export const duvarHedefi = (d) => d.hedef;

/** Saf işlev. Duvar hedef top sayısında biterse 3, bir top fazlasıyla 2, yoksa 1 kor işareti. */
export function isaretHesapla(hedef, top) {
  if (top <= hedef + S.ISARET_UC_PAY) return S.ISARET_EN_COK;
  if (top <= hedef + S.ISARET_IKI_PAY) return S.ISARET_EN_COK - 1;
  return 1;
}

function duvarYukle(d) {
  const w = d.duvarVer ? d.duvarVer(d.duvarNo) : duvarUret(d.tohum, d.duvarNo, { mod: d.mod, gucIzin: d.gucIzin });
  d.tur.set(w.tur); d.kat.set(w.kat); d.guc.set(w.guc);
  d.satirOx.fill(0); d.satirV.set(w.satirV);
  d.tav.fill(0); d.duvarTop = 0;
  d.hedef = hedefHesapla(d, w);
  let oz = 0, guc = 0;
  for (let i = 0; i < HUCRE; i++) {
    if (d.tur[i] === OZ && d.guc[i]) guc++;
    else if (d.tur[i] === OZ || d.tur[i] === CATLAK) oz++;
  }
  d.gucSayisi = guc;
  for (let r = 0; r < S.SATIR; r++) {
    const [a, b] = satirSinir(d.tur, r);
    d.satirMin[r] = a; d.satirMax[r] = b;
    if (a === 0 && b === 0) d.satirV[r] = 0;
  }
  d.kalanOz = oz; d.kalip = w.kalip ?? '';
  olay(d, 'duvar', { no: d.duvarNo });
}

function yeniTop(d) {
  const sv = seviye(d.mod, d.duvarNo);
  const g = d.tasinan; d.tasinan = 0;
  let hiz = topHizi(sv);
  if (g & bit(GUC.AGIR)) hiz *= S.AGIR_HIZ_KAT;
  if (d.rahat) hiz *= S.RAHAT_HIZ_KAT;
  let cg = cubukGenisligi(sv);
  if (g & bit(GUC.GENIS)) cg *= S.GENIS_KAT;
  if (d.rahat) cg *= S.RAHAT_CUBUK_KAT;
  d.cubukG = cg;
  d.cubukX = sinirla(d.cubukX, cg / 2, W - cg / 2);
  d.top = {
    x: W / 2, y: S.CUBUK_Y - R, vx: 0, vy: 0, hiz,
    sekme: 0, hak: S.SEKME_HAKKI,
    gucler: g, ucusSure: 0, donus: false, sonDegSure: 0, sonDegX: W / 2,
  };
  d.kor.length = 0;
  d.faz = 'bekle'; d.varis = false; d.nisanAci = 0;
  olay(d, 'top', { gucler: g });
}

function yonVer(t, u) {
  const a = sinirla(u, -1, 1) * S.CUBUK_ACI * RAD;
  t.vx = t.hiz * Math.sin(a); t.vy = -t.hiz * Math.cos(a);
}

/** Bekleyen ya da yapışık topu, çubuktaki değme yerine göre fırlatır. */
export function firlat(d) {
  if (d.faz !== 'bekle' && d.faz !== 'yapisik') return false;
  const yarim = d.cubukG / 2;
  if (d.faz === 'bekle') d.istat.firlatma++;
  yonVer(d.top, (d.top.x - d.cubukX) / yarim);
  d.top.y = S.CUBUK_Y - R; d.top.ucusSure = 0; d.top.donus = false; d.top.sonDegSure = 0; d.top.sonDegX = d.top.x;
  d.faz = 'ucus'; d.varis = false;
  olay(d, 'firlat');
  return true;
}

// ---------- olağan uçuş ----------

function ucusAdimi(d) {
  const t = d.top;
  for (let r = 0; r < S.SATIR; r++) {
    const v = d.satirV[r];
    if (v === 0) continue;
    let ox = d.satirOx[r] + v * DT;
    if (ox > d.satirMax[r]) { ox = 2 * d.satirMax[r] - ox; d.satirV[r] = -v; }
    else if (ox < d.satirMin[r]) { ox = 2 * d.satirMin[r] - ox; d.satirV[r] = -v; }
    d.satirOx[r] = ox;
  }
  t.ucusSure += DT;
  d.istat.ucusAdim++;
  if (t.donus) {
    t.y += S.DONUS_HIZ * DT;
  } else {
    t.x += t.vx * DT; t.y += t.vy * DT;
    let degdi = false;
    if (t.x < R) { t.x = 2 * R - t.x; t.vx = Math.abs(t.vx); degdi = true; olay(d, 'kenar'); }
    else if (t.x > W - R) { t.x = 2 * (W - R) - t.x; t.vx = -Math.abs(t.vx); degdi = true; olay(d, 'kenar'); }
    if (t.y < R) { t.y = 2 * R - t.y; t.vy = Math.abs(t.vy); degdi = true; olay(d, 'tavan'); }
    const n = degenler(d, t.x, t.y, R);
    for (let k = 0; k < n; k++) {
      const i = vurI[k], tur = d.tur[i];
      yansit(t, d, i, R);
      degdi = true;
      if (tur === KABUK) {
        d.kat[i]--; d.puan += S.PUAN_KABUK;
        if (d.kat[i] === 0) d.tur[i] = BOS;
        olay(d, 'kabuk', { i, kirildi: d.kat[i] === 0 });
      } else if (tur === OZ) {
        // Soğuk top özü kırmaz ama ısıtır. Tav tek kattır: ikinci değiş yalnız sektirir.
        if (d.tav[i] < S.TAV_KAT) { d.tav[i]++; d.istat.tav++; olay(d, 'tav', { i }); }
        else olay(d, 'red', { i });
      } else if (tur === CATLAK) {
        d.tur[i] = BOS; d.kalanOz--;
        olay(d, 'catlak', { i });
      } else olay(d, 'ayna', { i });
    }
    if (degdi) {
      t.sonDegSure = t.ucusSure; t.sonDegX = t.x;
      const enAz = t.hiz * SIN_MIN;
      if (Math.abs(t.vy) < enAz) {
        t.vy = t.vy < 0 ? -enAz : enAz;
        t.vx = (t.vx < 0 ? -1 : 1) * Math.sqrt(t.hiz * t.hiz - enAz * enAz);
      }
    }
    if (d.kalanOz === 0) { topBitir(d, 'catlak'); return; }
    if (t.ucusSure >= S.UCUS_SINIR) { t.donus = true; t.vx = 0; t.vy = S.DONUS_HIZ; olay(d, 'donus'); }
  }
  if (t.vy > 0 && t.y + R >= S.CUBUK_Y) {
    const fazla = t.y + R - S.CUBUK_Y;
    t.x -= t.vx * (fazla / t.vy);
    t.x = sinirla(t.x, R, W - R);
    t.y = S.CUBUK_Y - R;
    d.varis = true;
  }
}

/** Çubuğa varan topu o anki çubuk yerine göre sektirir, yapıştırır ya da kaçırır. */
export function cubukDegisi(d) {
  if (!d.varis) return;
  d.varis = false;
  const t = d.top, yarim = d.cubukG / 2, ofs = t.x - d.cubukX;
  if (t.ucusSure > d.istat.enUzunUcus) d.istat.enUzunUcus = t.ucusSure;
  if (Math.abs(ofs) > yarim + (d.rahat ? S.RAHAT_YAKALAMA_PAYI : S.YAKALAMA_PAYI) + 1e-6) {
    d.istat.kacan++;
    olay(d, 'kacti', { x: t.x });
    topBitir(d, 'kacti');
    return;
  }
  t.sekme++; t.donus = false; t.ucusSure = 0; t.sonDegSure = 0; t.sonDegX = t.x;
  d.istat.sekme++;
  olay(d, 'sekme', { no: t.sekme, hak: t.hak });
  if (t.sekme >= t.hak) {
    t.vx = 0; t.vy = 0; d.faz = 'nisan'; d.nisanAci = 0; d.istat.nisan++;
    olay(d, 'nisan');
  } else if (!d.akici) {
    t.vx = 0; t.vy = 0; d.faz = 'yapisik';
    olay(d, 'yapisti', { no: t.sekme, hak: t.hak });
  } else yonVer(t, ofs / yarim);
}

/** Bot ve test için: top çubuğa varana ya da uçuş bitene kadar ilerletir. */
export function ucusuBitir(d) {
  while (d.faz === 'ucus' && !d.varis) { ucusAdimi(d); d.adimNo++; }
  return d;
}

// ---------- kor atış ----------

/** Nişandaki topu kor olarak atar. Açı derece, -70 ile +70. */
export function korAt(d, aci) {
  if (d.faz !== 'nisan') return false;
  if (aci != null) d.nisanAci = centikle(aci);
  // Karne: bu yerden atılabilecek en iyi atış, atıştan önceki durumda bulunur. Botlarda (olay yok) hesaplanmaz.
  const enIyiOz = d.olaylar ? nisanTara(d).enIyiOz : null;
  d.kor = korTakimi(d.top.x, d.nisanAci, d.top.hiz, d.top.gucler);
  d.atis = { ...bosAtis(), bas: d.kalanOz, enIyiOz, olaylar: d.olaylar };
  d.faz = 'kor';
  olay(d, 'kor', { aci: d.nisanAci, x: d.top.x });
  return true;
}

function korFazAdimi(d) {
  const a = d.atis, once = a.puan;
  let canli = false;
  for (const b of d.kor) if (b.canli) { korAdimi(d, b, a, null); if (b.canli) canli = true; }
  d.puan += a.puan - once;
  if (!canli) {
    d.istat.atis++; d.istat.atisOz += a.oz;
    if (a.zincir > d.istat.enUzunAtis) d.istat.enUzunAtis = a.zincir;
    if (a.puan > d.istat.enIyiAtisPuan) d.istat.enIyiAtisPuan = a.puan;
    // güç kazanımı: en çok 2 farklı güç taşınır
    const sira = [];
    for (let v = a.gucSira; v > 0; v = Math.floor(v / 8)) sira.unshift(v % 8);
    for (const g of sira) {
      let say = 0; for (let k = 1; k <= 4; k++) if (d.tasinan & bit(k)) say++;
      if (say < S.TASIMA_SINIR || d.tasinan & bit(g)) { d.tasinan |= bit(g); olay(d, 'guc', { guc: g }); }
    }
    olay(d, 'sondu', { oz: a.oz, zincir: a.zincir, puan: a.puan, tav: a.tav, neden: d.kor[0] ? d.kor[0].neden : 'tavan', enIyiOz: a.enIyiOz ?? null, x: d.kor[0] ? d.kor[0].x : 0, y: d.kor[0] ? d.kor[0].y : 0 });
    topBitir(d, 'kor');
  }
}

/** Bot ve test için: kor atışı sonuna kadar ilerletir. */
export function korBitir(d) {
  while (d.faz === 'kor') { korFazAdimi(d); d.adimNo++; }
  return d;
}

function topBitir(d, neden) {
  const a = d.atis;
  d.toplar -= 1;
  d.duvarTop += 1;
  const kosu = d.mod === 'kosu';
  if (neden === 'kor' && kosu && a.uzun >= S.UZUN_ATIS_OZ) { d.toplar += S.UZUN_ATIS_TOP; olay(d, 'ek-top', { adet: S.UZUN_ATIS_TOP, neden: 'uzun-atis' }); }
  if (d.kalanOz === 0) {
    d.puan += S.PUAN_DUVAR;
    if (neden === 'kor' && a.bas >= S.TEK_ATIS_OZ) { d.puan += S.PUAN_TEK_ATIS; olay(d, 'tek-atis'); }
    if (d.gucSayisi > 0) olay(d, 'guc-kacti', { adet: d.gucSayisi });
    const isaret = { no: d.duvarNo, hedef: d.hedef, top: d.duvarTop, isaret: isaretHesapla(d.hedef, d.duvarTop) };
    d.isaretler.push(isaret);
    olay(d, 'duvar-bitti', isaret);
    if (kosu) { d.toplar += S.DUVAR_TOP; olay(d, 'ek-top', { adet: S.DUVAR_TOP, neden: 'duvar' }); }
    if (kosu && d.duvarNo === S.USTA_DUVAR && !d.ustaGecildi) { d.ustaGecildi = true; olay(d, 'usta'); }
    if (!kosu && d.duvarNo >= S.GUNLUK_DUVAR) {
      d.tamamlandi = true; d.faz = 'bitti'; d.kor.length = 0;
      olay(d, 'bitti', { tamamlandi: true });
      return;
    }
    d.duvarNo++;
    duvarYukle(d);
  }
  if (kosu && d.toplar > S.TOP_TAVAN) d.toplar = S.TOP_TAVAN;
  // Tav topun ısısıdır: top bitince söner. Her top kendi atışını kendi sekmeleriyle hazırlar.
  let tavli = 0;
  for (let i = 0; i < HUCRE; i++) if (d.tav[i]) { tavli++; d.tav[i] = 0; }
  if (tavli) olay(d, 'tav-sondu', { adet: tavli });
  d.atis = bosAtis();
  if (d.toplar <= 0) { d.toplar = 0; d.faz = 'bitti'; d.kor.length = 0; olay(d, 'bitti', { tamamlandi: false }); return; }
  yeniTop(d);
}

// ---------- adım ----------

/**
 * Tek sabit adım (1/120 sn).
 * girdi: { hedefX?: number, firlat?: boolean, aci?: number }
 */
export function adim(d, girdi) {
  if (d.faz === 'bitti') return d;
  if (girdi) {
    if (girdi.hedefX != null) d.cubukX = sinirla(girdi.hedefX, d.cubukG / 2, W - d.cubukG / 2);
    if (girdi.aci != null && d.faz === 'nisan') d.nisanAci = centikle(girdi.aci);
  }
  switch (d.faz) {
    case 'bekle': case 'yapisik': if (girdi && girdi.firlat) firlat(d); break;
    case 'nisan': if (girdi && girdi.firlat) korAt(d, null); break;
    case 'ucus': ucusAdimi(d); if (d.varis) cubukDegisi(d); break;
    case 'kor': korFazAdimi(d); break;
  }
  d.adimNo++;
  return d;
}

/**
 * Kare süresinden bağımsız ilerleme. dt saniyedir.
 * girdiVer: (adimNo) => girdi ya da doğrudan girdi nesnesi.
 */
export function ilerlet(d, dt, girdiVer, enCokAdimNo = Infinity) {
  d.birikim += Math.min(dt, 0.25);
  const ver = typeof girdiVer === 'function' ? girdiVer : () => girdiVer;
  let n = 0;
  while (d.birikim >= DT - 1e-9 && d.adimNo < enCokAdimNo && d.faz !== 'bitti') {
    adim(d, ver(d.adimNo));
    d.birikim -= DT; n++;
  }
  if (d.faz === 'bitti' || d.adimNo >= enCokAdimNo) d.birikim = 0;
  return n;
}

// ---------- önizleme ----------

const ONIZLE_ADIM = 2600; // en uzun uçuş 18 sn ve dönüş: 20 sn altı, 2400 adım

/**
 * Bekleyen ya da duran top için fırlatış planı. Durumu değiştirmez.
 * Dönen dizi: [çıkış, ilk değiş]. Ek alanlar:
 *   yol: çıkıştan inişe bütün köşe noktaları. inis: çubuk hizasındaki iniş x değeri, top dönmeyecekse null.
 *   son: bu fırlatışın inişi son sekmedir, kor buradan atılır. tamYol: yolun tamamı çizilir (ilk duvarlar).
 *   tav: bu uçuşta tavlanacak öz sayısı.
 */
export function firlatOnizle(d) {
  if (d.faz !== 'bekle' && d.faz !== 'yapisik') return null;
  const k = kopya(d);
  firlat(k);
  const t = k.top;
  const bas = { x: t.x, y: t.y };
  const yol = [bas];
  let ilk = null, deg = 0, donus = false, px = t.x, py = t.y;
  for (let n = 0; n < ONIZLE_ADIM && k.faz === 'ucus' && !k.varis; n++) {
    ucusAdimi(k);
    if (k.faz !== 'ucus' || k.top !== t) break; // duvar bu uçuşta bitti
    px = t.x; py = t.y;
    if (t.sonDegSure !== deg || t.donus !== donus) {
      deg = t.sonDegSure; donus = t.donus;
      const p = { x: px, y: py };
      if (!ilk) ilk = p;
      if (!k.varis) yol.push(p);
    }
  }
  const dondu = k.faz === 'ucus' && k.varis && k.top === t;
  yol.push({ x: px, y: py });
  const sonuc = [bas, ilk ?? { x: px, y: py }];
  sonuc.yol = yol;
  sonuc.inis = dondu ? t.x : null;
  sonuc.son = d.top.sekme + 1 >= d.top.hak;
  sonuc.tamYol = d.mod === 'kosu' && d.duvarNo <= S.TAM_YOL_DUVAR;
  sonuc.tav = k.istat.tav - d.istat.tav;
  return sonuc;
}

/**
 * Uçan topun çubuk hizasına ineceği yer. Durumu değiştirmez.
 * kesin: yolda başka değiş kalmadı, top artık dümdüz iniyor.
 * Top dönmeyecekse (duvar bu uçuşta bitiyorsa) null döner.
 */
export function inisTahmini(d) {
  if (d.faz !== 'ucus') return null;
  const k = kopya(d);
  const deg = k.top.sonDegSure, donus = k.top.donus;
  ucusuBitir(k);
  if (k.faz !== 'ucus' || k.duvarNo !== d.duvarNo) return null;
  return { x: k.top.x, kesin: k.top.sonDegSure === deg && k.top.donus === donus };
}

/** Nişan çizgisi için: birinci çizginin köşe noktaları ve kırılacak özler. */
export function atisOnizle(d, aci) {
  const noktalar = []; noktalar.kirilan = []; noktalar.gucAlan = []; noktalar.gucSoguk = [];
  const s = atisDene(d, d.top.x, aci, d.top.hiz, d.top.gucler, false, noktalar);
  const { kirilan, gucAlan, gucSoguk } = noktalar;
  delete noktalar.kirilan; delete noktalar.gucAlan; delete noktalar.gucSoguk;
  let puan = s.puan;
  if (s.biter) puan += S.PUAN_DUVAR + (d.kalanOz >= S.TEK_ATIS_OZ ? S.PUAN_TEK_ATIS : 0);
  return { noktalar, kirilan, gucAlan, gucSoguk, oz: s.oz, puan, zincir: s.zincir, tav: s.tav, neden: s.neden, duvarBiter: s.biter, tamYol: d.mod === 'kosu' && d.duvarNo <= S.TAM_YOL_DUVAR };
}

const ACILAR = Array.from({ length: Math.round((2 * S.NISAN_ACI) / S.NISAN_CENTIK) + 1 }, (_, k) => k * S.NISAN_CENTIK - S.NISAN_ACI);
const taramaBellek = new WeakMap();

/**
 * Nişandaki top için 29 çentiğin hepsini dener. Durumu değiştirmez. Zaman durduğu için sonuç nişan boyunca aynıdır.
 * Dönen dizi: { aci, oz, puan, zincir, neden, noktalar }. Ek alanlar: enIyiOz, enIyiAci.
 * Atış karnesi ve dokunmayla açı seçimi bunu kullanır.
 */
export function nisanTara(d, taze = false) {
  const t = d.top;
  let h = 2166136261;
  for (let i = 0; i < HUCRE; i++) { h ^= d.tur[i] + 8 * d.kat[i] + 64 * d.tav[i] + 128 * d.guc[i]; h = Math.imul(h, 16777619); }
  const anahtar = `${d.duvarNo}|${d.istat.nisan}|${t.x}|${t.hiz}|${t.gucler}|${d.kalanOz}|${h}`;
  const eski = taramaBellek.get(d);
  if (!taze && eski && eski.anahtar === anahtar) return eski;
  const liste = [];
  let enIyiOz = -1, enIyiAci = 0;
  for (const aci of ACILAR) {
    const noktalar = []; noktalar.kirilan = [];
    const s = atisDene(d, t.x, aci, t.hiz, t.gucler, false, noktalar);
    const kirilan = noktalar.kirilan; delete noktalar.kirilan;
    liste.push({ aci, oz: s.oz, puan: s.puan, zincir: s.zincir, neden: s.neden, kirilan, noktalar });
    // Eşitlikte dike yakın açı seçilir.
    if (s.oz > enIyiOz || (s.oz === enIyiOz && Math.abs(aci) < Math.abs(enIyiAci))) { enIyiOz = s.oz; enIyiAci = aci; }
  }
  liste.enIyiOz = enIyiOz; liste.enIyiAci = enIyiAci; liste.anahtar = anahtar;
  taramaBellek.set(d, liste);
  return liste;
}

// ---------- kopya, özet, kayıt ----------

export function kopya(d) {
  return {
    ...d, top: { ...d.top }, kor: d.kor.map((b) => ({ ...b })), atis: { ...d.atis, olaylar: null }, istat: { ...d.istat },
    tur: d.tur.slice(), kat: d.kat.slice(), guc: d.guc.slice(), tav: d.tav.slice(), isaretler: d.isaretler.slice(),
    satirOx: d.satirOx.slice(), satirV: d.satirV.slice(), satirMin: d.satirMin.slice(), satirMax: d.satirMax.slice(),
    olaylar: null,
  };
}

/** Durumun karşılaştırılabilir kısa özeti. */
export function ozet(d) {
  const t = d.top, f = (v) => (Math.round(v * 1e6) / 1e6).toString();
  let h = 2166136261;
  const kat = (v) => { h ^= v; h = Math.imul(h, 16777619); };
  for (let i = 0; i < HUCRE; i++) { kat(d.tur[i]); kat(d.kat[i]); kat(d.guc[i]); kat(d.tav[i]); }
  return [
    d.mod, d.duvarNo, d.puan, d.toplar, d.faz, d.adimNo, d.tasinan, f(d.cubukX), f(d.nisanAci),
    f(t.x), f(t.y), f(t.vx), f(t.vy), t.sekme, t.hak, t.gucler,
    d.kor.map((b) => f(b.x) + ',' + f(b.y)).join('/'),
    [...d.satirOx].map(f).join(','), d.kalanOz, d.gucSayisi, (h >>> 0).toString(16),
  ].join('|');
}

/** localStorage için düz nesne. */
export function disaAktar(d) {
  const o = { ...d, top: { ...d.top }, kor: d.kor.map((b) => ({ ...b })), atis: { ...d.atis }, istat: { ...d.istat }, isaretler: d.isaretler.map((x) => ({ ...x })) };
  for (const k of ['tur', 'kat', 'guc', 'tav', 'satirOx', 'satirV', 'satirMin', 'satirMax']) o[k] = Array.from(d[k]);
  delete o.olaylar; delete o.duvarVer; delete o.atis.olaylar;
  return o;
}

/**
 * Düz nesneden koşu durumu. Eski sürüm kayıt (tav, hedef ve işaret alanı olmayan) eksik alanları doldurularak açılır.
 */
export function iceAktar(o) {
  const d = { ...o, top: { ...o.top }, kor: (o.kor ?? []).map((b) => ({ neden: '', ...b })), atis: { ...bosAtis(), ...o.atis }, istat: { tav: 0, enIyiAtisPuan: 0, ...o.istat } };
  for (const k of ['tur', 'kat', 'guc']) d[k] = Uint8Array.from(o[k]);
  d.tav = Array.isArray(o.tav) && o.tav.length === HUCRE ? Uint8Array.from(o.tav) : new Uint8Array(HUCRE);
  for (const k of ['satirOx', 'satirV', 'satirMin', 'satirMax']) d[k] = Float64Array.from(o[k]);
  d.olaylar = []; d.duvarVer = null;
  d.surum = DURUM_SURUM;
  d.duvarTop = Number.isInteger(o.duvarTop) && o.duvarTop >= 0 ? o.duvarTop : 0;
  d.isaretler = Array.isArray(o.isaretler) ? o.isaretler.map((x) => ({ no: x.no, hedef: x.hedef, top: x.top, isaret: x.isaret })) : [];
  // Hedef duvarın özgün halinden okunur: yarım duvarın kalan özlerinden değil.
  d.hedef = Number.isInteger(o.hedef) && o.hedef >= 1 && o.hedef <= HEDEF_EN_COK ? o.hedef : hedefHesapla(d, duvarUret(d.tohum, d.duvarNo, { mod: d.mod, gucIzin: d.gucIzin }));
  if (d.faz === 'kor') d.atis.olaylar = d.olaylar;
  return d;
}
