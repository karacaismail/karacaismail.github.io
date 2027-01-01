// Kenardan: saf kural modülü.
// DOM, saat ve rastgele sayı kaynağı kullanmaz. Aynı durum ve aynı hamle her yerde aynı sonucu verir.
//
// Kural (süpürme yönü): Taşa dokunulmaz. Bir sıra (satır ya da sütun) ve bir yön seçilir.
// Fiske o sıranın kenarından girer, yolundaki ilk dolu hücreye değer.
// Değdiği taşın aynı renkli komşu grubu en az 2 taşsa gider.
// Sonra bütün taşlar fiskenin gittiği yöne kayar ve yığılır.
// Tahta yeniden dolmaz. Kayma sonrası kendiliğinden patlama olmaz.

export const BOS = 0;
export const ORTAK = 6;
export const KAZIK = 7;
export const EN_COK_RENK = 5;
export const ORTAK_ESIK = 5; // bu kadar ya da daha çok taşlı grup ortak taş bırakır
export const PUAN = Object.freeze({ tas: 10, fiske: 25, temiz: 100 });
export const YONLER = Object.freeze(['>', '<', 'v', '^']);
export const RENK_ADLARI = Object.freeze(['', 'kiremit', 'zeytin', 'deniz camı', 'hardal', 'erik']);

const KARAKTER = '.12345o#';

// ---------- Tohumlu rastgelelik (yalnız tam sayı işlemleri) ----------

export function rastgeleUret(tohum) {
  let a = tohum >>> 0;
  const ham = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
  return {
    ham,
    // 0 ile n-1 arasında tam sayı
    tam: (n) => Math.floor((ham() / 4294967296) * n),
    // 0 ile 1 arasında kesir
    kesir: () => ham() / 4294967296,
  };
}

export function tohumKar(...sayilar) {
  let h = 0x811c9dc5;
  for (const s of sayilar) {
    let x = s >>> 0;
    for (let i = 0; i < 4; i++) {
      h ^= x & 255;
      h = Math.imul(h, 0x01000193) >>> 0;
      x >>>= 8;
    }
  }
  return h >>> 0;
}

// ---------- Tahta okuma ve yazma ----------

export function tahtaOku(satirlar) {
  const h = satirlar.length;
  const w = satirlar[0].length;
  const hucre = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    if (satirlar[y].length !== w) throw new Error('Satır uzunlukları eşit olmalı.');
    for (let x = 0; x < w; x++) {
      const k = KARAKTER.indexOf(satirlar[y][x]);
      if (k < 0) throw new Error('Bilinmeyen hücre: ' + satirlar[y][x]);
      hucre[y * w + x] = k;
    }
  }
  return { w, h, hucre };
}

export function tahtaYaz(durum) {
  const { w, h, hucre } = durum;
  const cikti = [];
  for (let y = 0; y < h; y++) {
    let s = '';
    for (let x = 0; x < w; x++) s += KARAKTER[hucre[y * w + x]];
    cikti.push(s);
  }
  return cikti;
}

// ---------- Durum ----------

export function durumOlustur({ w, h, hucre, fiske, izin = 0, usta = 0, ortakAcik = false }) {
  if (w < 1 || h < 1 || hucre.length !== w * h) throw new Error('Tahta boyutu hatalı.');
  return {
    w, h,
    hucre: Uint8Array.from(hucre),
    fiske,          // kalan fiske
    butce: fiske,   // başlangıçtaki fiske
    izin,           // geçmek için kalabilecek en çok taş
    usta,           // usta sayısı (3. çentik eşiği)
    ortakAcik,
    giden: 0,       // giden taş toplamı
    kullanilan: 0,  // harcanan fiske
    bitirildi: false,
  };
}

// ---------- Hamle yazımı: "S3>" (3. satır, sağa), "K2v" (2. sütun, aşağı) ----------

export function hamleCoz(metin) {
  if (typeof metin !== 'string') {
    if (metin && metin.eksen && metin.yon) return hamleCoz(hamleYaz(metin));
    throw new Error('Hamle okunamadı.');
  }
  const m = /^([SK])(\d+)([<>v^])$/.exec(metin);
  if (!m) throw new Error('Hamle okunamadı: ' + metin);
  const eksen = m[1], sira = Number(m[2]), yon = m[3];
  const yatay = yon === '>' || yon === '<';
  if ((eksen === 'S') !== yatay) throw new Error('Yön sıraya uymuyor: ' + metin);
  if (sira < 1) throw new Error('Sıra 1 ile başlar: ' + metin);
  return { eksen, sira, yon };
}

export function hamleYaz(hamle) {
  return hamle.eksen + hamle.sira + hamle.yon;
}

// İç gösterim: yön 0 '>' 1 '<' 2 'v' 3 '^', sıra 0 tabanlı.
function icHamle(durum, hamle) {
  const c = hamleCoz(hamle);
  const sinir = c.eksen === 'S' ? durum.h : durum.w;
  if (c.sira > sinir) throw new Error('Sıra tahtanın dışında: ' + hamleYaz(c));
  return { yon: YONLER.indexOf(c.yon), sira: c.sira - 1 };
}

function hamleMetni(yon, sira) {
  return (yon < 2 ? 'S' : 'K') + (sira + 1) + YONLER[yon];
}

// ---------- Fiske, grup, kayma ----------

function isabetIc(w, h, hucre, yon, sira) {
  if (yon === 0) { for (let x = 0; x < w; x++) if (hucre[sira * w + x]) return sira * w + x; }
  else if (yon === 1) { for (let x = w - 1; x >= 0; x--) if (hucre[sira * w + x]) return sira * w + x; }
  else if (yon === 2) { for (let y = 0; y < h; y++) if (hucre[y * w + sira]) return y * w + sira; }
  else { for (let y = h - 1; y >= 0; y--) if (hucre[y * w + sira]) return y * w + sira; }
  return -1;
}

// İç gösterimle isabet (botlar için): yön 0-3, sıra 0 tabanlı.
export function isabetHucre(durum, yon, sira) {
  return isabetIc(durum.w, durum.h, durum.hucre, yon, sira);
}

export function isabetBul(durum, hamle) {
  const { yon, sira } = icHamle(durum, hamle);
  return isabetIc(durum.w, durum.h, durum.hucre, yon, sira);
}

// Başlangıç hücresinden, verilen renk ve ortak taşlar üzerinden dört yönlü yayılım.
// Çalışma alanı modül içinde tutulur ve her çağrıda yeni damga alır. Dışarıdan görünen durum yoktur.
let calismaBoy = 64;
let gorulDamga = new Uint32Array(calismaBoy);
let yiginAlan = new Int32Array(calismaBoy);
let damgaNo = 0;
function yayil(w, h, hucre, bas, renk) {
  const n = w * h;
  if (n > calismaBoy) { calismaBoy = n; gorulDamga = new Uint32Array(n); yiginAlan = new Int32Array(n); damgaNo = 0; }
  if (damgaNo > 4000000000) { gorulDamga.fill(0); damgaNo = 0; }
  const damga = ++damgaNo;
  const gorul = gorulDamga, yigin = yiginAlan;
  const grup = [];
  let ust = 0;
  yigin[ust++] = bas;
  gorul[bas] = damga;
  while (ust > 0) {
    const i = yigin[--ust];
    grup.push(i);
    const x = i % w;
    let j, v;
    if (x > 0) { j = i - 1; if (gorul[j] !== damga) { v = hucre[j]; if (v === renk || v === ORTAK) { gorul[j] = damga; yigin[ust++] = j; } } }
    if (x < w - 1) { j = i + 1; if (gorul[j] !== damga) { v = hucre[j]; if (v === renk || v === ORTAK) { gorul[j] = damga; yigin[ust++] = j; } } }
    if (i >= w) { j = i - w; if (gorul[j] !== damga) { v = hucre[j]; if (v === renk || v === ORTAK) { gorul[j] = damga; yigin[ust++] = j; } } }
    if (i < n - w) { j = i + w; if (gorul[j] !== damga) { v = hucre[j]; if (v === renk || v === ORTAK) { gorul[j] = damga; yigin[ust++] = j; } } }
  }
  return grup;
}

function grupIc(w, h, hucre, bas) {
  const v = hucre[bas];
  if (v === BOS || v === KAZIK) return { grup: [], renk: 0 };
  if (v !== ORTAK) return { grup: yayil(w, h, hucre, bas, v), renk: v };
  // Ortak taş: en büyük grubu veren rengi alır. Eşitlikte küçük renk numarası kazanır.
  let en = null, enRenk = 0;
  for (let r = 1; r <= EN_COK_RENK; r++) {
    const g = yayil(w, h, hucre, bas, r);
    if (!en || g.length > en.length) { en = g; enRenk = r; }
  }
  // Hiç renkli taş katılmadıysa grup yalnız ortak taşlardır.
  let renkli = false;
  for (const i of en) if (hucre[i] !== ORTAK) { renkli = true; break; }
  return { grup: en, renk: renkli ? enRenk : ORTAK };
}

// Hücredeki taşın grubu (taşın kendisi dahil). Boş hücre ve kazık için boş dizi.
export function grupBul(durum, hucreNo) {
  return grupIc(durum.w, durum.h, durum.hucre, hucreNo).grup;
}

// Taşları yerinde kaydırır. Oynayan taş varsa true döner. tasima verilirse eski yer -> yeni yer yazar.
function kaydirIc(w, h, hucre, yon, tasima) {
  let oynadi = false;
  const yatay = yon < 2;
  const ileri = yon === 0 || yon === 2; // sona doğru yığılır
  const sayi = yatay ? h : w;
  const uzun = yatay ? w : h;
  const adim = yatay ? 1 : w;
  for (let s = 0; s < sayi; s++) {
    const taban = yatay ? s * w : s;
    let yaz = ileri ? uzun - 1 : 0;
    for (let k = 0; k < uzun; k++) {
      const p = ileri ? uzun - 1 - k : k;
      const i = taban + p * adim;
      const v = hucre[i];
      if (v === BOS) continue;
      if (v === KAZIK) { yaz = ileri ? p - 1 : p + 1; continue; }
      if (p !== yaz) {
        const j = taban + yaz * adim;
        hucre[j] = v; hucre[i] = BOS; oynadi = true;
        if (tasima) tasima.push({ nereden: i, nereye: j });
      }
      yaz += ileri ? -1 : 1;
    }
  }
  return oynadi;
}

// Hızlı adım (botlar için). Kabul edilmeyen hamlede null döner.
export function adim(durum, yon, sira, ayrinti) {
  if (durum.bitirildi || durum.fiske <= 0) return null;
  const { w, h } = durum;
  const eski = durum.hucre;
  const bas = isabetIc(w, h, eski, yon, sira);
  let grup = [], renk = 0;
  if (bas >= 0 && eski[bas] !== KAZIK) {
    const g = grupIc(w, h, eski, bas);
    if (g.grup.length >= 2) { grup = g.grup; renk = g.renk; }
  }
  const hucre = Uint8Array.from(eski);
  for (let k = 0; k < grup.length; k++) hucre[grup[k]] = BOS;
  const ortakDogdu = durum.ortakAcik && grup.length >= ORTAK_ESIK;
  if (ortakDogdu) hucre[bas] = ORTAK;
  const tasima = ayrinti ? [] : null;
  const oynadi = kaydirIc(w, h, hucre, yon, tasima);
  if (!grup.length && !oynadi) return null;
  const yeni = {
    w, h, hucre,
    fiske: durum.fiske - 1,
    butce: durum.butce,
    izin: durum.izin,
    usta: durum.usta,
    ortakAcik: durum.ortakAcik,
    giden: durum.giden + grup.length,
    kullanilan: durum.kullanilan + 1,
    bitirildi: false,
    sonGiden: grup.length,
    sonOrtak: ortakDogdu,
    sonGrup: grup,
  };
  if (!ayrinti) return yeni;
  const tur = bas < 0 ? 'yok' : eski[bas] === KAZIK ? 'kazik' : eski[bas] === ORTAK ? 'ortak' : 'tas';
  return {
    durum: yeni,
    olay: {
      hamle: hamleMetni(yon, sira),
      isabet: bas,
      isabetTur: tur,
      grup,
      renk,
      bosFiske: grup.length === 0,
      ortakDogdu,
      ortakHucre: ortakDogdu ? bas : -1,
      kayma: tasima,
    },
  };
}

// Hamleyi uygular. { durum, olay } döner. Hiçbir şeyi değiştirmeyen hamlede null döner, fiske harcanmaz.
export function hamleUygula(durum, hamle) {
  const { yon, sira } = icHamle(durum, hamle);
  if (bittiMi(durum)) return null;
  return adim(durum, yon, sira, true);
}

// Önizleme: gidecek grubu ve kayma yönünü verir. Kayma sonrasını vermez.
export function onizle(durum, hamle) {
  const { yon, sira } = icHamle(durum, hamle);
  const { w, h, hucre } = durum;
  const bas = isabetIc(w, h, hucre, yon, sira);
  const tur = bas < 0 ? 'yok' : hucre[bas] === KAZIK ? 'kazik' : hucre[bas] === ORTAK ? 'ortak' : 'tas';
  let grup = [], renk = 0;
  if (tur === 'tas' || tur === 'ortak') {
    const g = grupIc(w, h, hucre, bas);
    renk = g.renk;
    if (g.grup.length >= 2) grup = g.grup;
  }
  const gecerli = !bittiMi(durum) && adim(durum, yon, sira, false) !== null;
  return {
    gecerli,
    hamle: hamleMetni(yon, sira),
    yon: YONLER[yon],
    isabet: bas,
    isabetTur: tur,
    grup,
    renk,
    bosFiske: grup.length === 0,
    ortakDogar: durum.ortakAcik && grup.length >= ORTAK_ESIK,
  };
}

// Kabul edilen bütün hamleler (yazım sırası sabit: S1> S1< ... K1v K1^ ...).
export function gecerliHamleler(durum) {
  const liste = [];
  if (bittiMi(durum)) return liste;
  for (let s = 0; s < durum.h; s++) for (let y = 0; y < 2; y++) if (adim(durum, y, s, false)) liste.push(hamleMetni(y, s));
  for (let s = 0; s < durum.w; s++) for (let y = 2; y < 4; y++) if (adim(durum, y, s, false)) liste.push(hamleMetni(y, s));
  return liste;
}

// ---------- Sayım, bitiş, puan ----------

export function kalanTas(durum) {
  let n = 0;
  const c = durum.hucre;
  for (let i = 0; i < c.length; i++) if (c[i] !== BOS && c[i] !== KAZIK) n++;
  return n;
}

function hamleVarMi(durum) {
  for (let s = 0; s < durum.h; s++) for (let y = 0; y < 2; y++) if (adim(durum, y, s, false)) return true;
  for (let s = 0; s < durum.w; s++) for (let y = 2; y < 4; y++) if (adim(durum, y, s, false)) return true;
  return false;
}

export function bittiMi(durum) {
  if (durum.bitirildi || durum.fiske <= 0) return true;
  if (kalanTas(durum) === 0) return true;
  return !hamleVarMi(durum);
}

// "Burada bitirin": kalan taş izin sayısını aşmıyorsa bölümü kapatır. Aksi halde null.
export function burayaKadar(durum) {
  if (bittiMi(durum)) return null;
  if (kalanTas(durum) > durum.izin) return null;
  return { ...durum, bitirildi: true };
}

export function puanHesapla({ giden, fiske, temiz }) {
  return giden * PUAN.tas + fiske * PUAN.fiske + (temiz ? PUAN.temiz : 0);
}

// Çentik: 1 geçtiniz, 2 tahta tam boş, 3 tam boş ve fiske sayınız usta sayısını aşmıyor.
export function sonuc(durum) {
  const kalan = kalanTas(durum);
  const temiz = kalan === 0;
  const puan = puanHesapla({ giden: durum.giden, fiske: durum.fiske, temiz });
  const ortak = { kalan, izin: durum.izin, kullanilan: durum.kullanilan, usta: durum.usta, puan };
  if (!bittiMi(durum)) return { durum: 'suruyor', centik: 0, ...ortak };
  if (temiz) return { durum: 'temiz', centik: durum.kullanilan <= durum.usta ? 3 : 2, ...ortak };
  if (kalan <= durum.izin) return { durum: 'gecti', centik: 1, ...ortak };
  return { durum: 'olmadi', centik: 0, ...ortak };
}

// ---------- Özet ve yeniden oynatma ----------

// Durumun 8 haneli özeti (FNV-1a). Kayıt doğrulaması ve belirlenimcilik testi için.
export function ozet(durum) {
  let h = 0x811c9dc5;
  const kat = (b) => { h ^= b & 255; h = Math.imul(h, 0x01000193) >>> 0; };
  kat(durum.w); kat(durum.h);
  for (let i = 0; i < durum.hucre.length; i++) kat(durum.hucre[i]);
  kat(durum.fiske); kat(durum.giden); kat(durum.giden >>> 8); kat(durum.kullanilan); kat(durum.bitirildi ? 1 : 0);
  return h.toString(16).padStart(8, '0');
}

// Başlangıç durumuna hamle listesini uygular. Kabul edilmeyen hamlede hata verir.
export function yenidenOynat(baslangic, hamleler) {
  let d = baslangic;
  for (const h of hamleler) {
    const r = hamleUygula(d, h);
    if (!r) throw new Error('Kayıttaki hamle uygulanamadı: ' + h);
    d = r.durum;
  }
  return d;
}

// Ekran okuyucu cümlesi için ham bilgi üretmez. Yalnız yönün kenar adını verir.
export const GIRIS_KENARI = Object.freeze({ '>': 'sol', '<': 'sağ', 'v': 'üst', '^': 'alt' });
