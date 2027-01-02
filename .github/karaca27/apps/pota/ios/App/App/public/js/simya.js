// POTA çekirdek fizik, korumalı torba RNG ve sinerji motoru (saf ES modülü, DOM kullanmaz)
// Ekran metinleri js/metinler.js içindedir. Buradaki ad ve sembol alanları içerik verisidir.

export const ELEMENTLER = {
  kor: {
    ad: 'Kor',
    sembol: '▲',
    renkToken: '--el-kor',
    vurguToken: '--el-kor-vurgu',
    kutle: 1.0,
    esneklik: 0.56
  },
  civa: {
    ad: 'Cıva',
    sembol: '●',
    renkToken: '--el-civa',
    vurguToken: '--el-civa-vurgu',
    kutle: 0.88,
    esneklik: 0.74
  },
  demir: {
    ad: 'Demir',
    sembol: '◆',
    renkToken: '--el-demir',
    vurguToken: '--el-demir-vurgu',
    kutle: 1.42,
    esneklik: 0.46
  },
  miknatis: {
    ad: 'Mıknatıs',
    sembol: '✦',
    renkToken: '--el-miknatis',
    vurguToken: '--el-miknatis-vurgu',
    kutle: 1.12,
    esneklik: 0.54
  },
  katalizor: {
    ad: 'Katalizör',
    sembol: '★',
    renkToken: '--el-katalizor',
    vurguToken: '--el-katalizor-vurgu',
    kutle: 0.96,
    esneklik: 0.64
  }
};

export const MUHUR_SABLONLARI = {
  bakir_can: {
    kod: 'bakir_can',
    ad: 'Bakır Çan',
    sembol: '🔔',
    renkToken: '--muhur-can'
  },
  prizma_civisi: {
    kod: 'prizma_civisi',
    ad: 'Prizma Çivisi',
    sembol: '◇',
    renkToken: '--muhur-prizma'
  },
  koruk_halkasi: {
    kod: 'koruk_halkasi',
    ad: 'Körük Halkası',
    sembol: '⇑',
    renkToken: '--muhur-koruk'
  },
  cekim_pimi: {
    kod: 'cekim_pimi',
    ad: 'Çekim Pimi',
    sembol: '⊕',
    renkToken: '--muhur-cekim'
  },
  altin_cember: {
    kod: 'altin_cember',
    ad: 'Altın Çember',
    sembol: '☼',
    renkToken: '--muhur-altin'
  }
};

// Pota geometrisi (normalleştirilmiş birim). Çizim ve testler aynı sayıları kullanır.
export const POTA_GEOMETRI = Object.freeze({
  merkezY: 0.56,
  yaricap: 0.43,
  bogazYari: 0.34,
  bogazAltY: 0.4,
  agizY: 0.17,
  tavanY: 0.12
});

// Pota ağzı çizgisi: durulan hiçbir taş bu çizginin üstünde kalamaz.
export const AGIZ_CIZGI_Y = 0.3;

// Beş mühür yuvası. Sayı aynıdır, yalnız konum ve yarıçap ayarlandı (kilit onarımı).
// Eski düzende mühürler potanın içinde yan yanaydı ve taşlar aralarında sıkışıyordu.
// Yeni düzen: 0 ve 1 omuz mühürleri, 3 ve 4 alt mühürler pota duvarına gömülüdür (duvar boşluğu yoktur).
// 2 numaralı mühür ağzın ortasındadır. Boğaz duvarına 0,305, omuz mühürlerine 0,265 boşluk bırakır.
// Kural: iki mühür arası boşluk ve duvar boşluğu seviye 2 taşın çapından (0,176) geniştir ya da hiç yoktur.
const MUHUR_YUVASI = [
  { xNorm: -0.35, yNorm: 0.44, r: 0.07 },
  { xNorm: 0.35, yNorm: 0.44, r: 0.07 },
  { xNorm: 0.0, yNorm: 0.32, r: 0.035 },
  { xNorm: -0.33, yNorm: 0.8, r: 0.05 },
  { xNorm: 0.33, yNorm: 0.8, r: 0.05 }
];

export function muhurYuvalari() {
  return MUHUR_YUVASI.map((y) => ({ ...y }));
}

// Ölçümle ayarlanan sayılar. İçerik envanteri değildir. Değişiklik gerekçesi OLCUM.md içindedir.
export const AYAR = {
  hedefTemel: [0, 150, 380, 760, 1300, 2100, 2600],
  hedefBuyume: 1.2,
  zincirBirlesme: 0.35,
  zincirKatalizor: 0.65,
  harliOcak: 0.35,
  surtunme: { normal: 0.992, sinav: 0.98, odul: 0.994 },
  sarsmaYukari: 0.7,
  sarsmaYatay: 0.34,
  dinlenmeHizi: 0.09,
  durulmaHizi: 0.075,
  durulmaSuresi: 0.22,
  sonumBaslangic: 3.2,
  sonumCarpani: 0.9,
  enUzunAtis: 6,
  hedefSonrasiBekleme: 0.9,
  hitStopTaban: 0.03,
  hitStopZincir: 0.02,
  hitStopBuyuk: 0.05,
  dalgaBasiTasSiniri: 4
};

export const YILDIZ_KURALLARI = Object.freeze({ atisArtir: 2, zincirHedef: 3 });

export function yildizHesapla({ kalanAtis = 0, enUzunZincir = 0 } = {}) {
  const kosullar = {
    gecti: true,
    atisArtirdi: kalanAtis >= YILDIZ_KURALLARI.atisArtir,
    zincirKurdu: enUzunZincir >= YILDIZ_KURALLARI.zincirHedef
  };
  return { yildiz: 1 + (kosullar.atisArtirdi ? 1 : 0) + (kosullar.zincirKurdu ? 1 : 0), kosullar };
}

const SEVIYE_YARICAP = [0, 0.068, 0.088, 0.11, 0.134, 0.158, 0.184];
const SEVIYE_TABAN_OZ = [0, 16, 38, 84, 180, 380, 780];

export function yaricapHesapla(seviye) {
  return SEVIYE_YARICAP[Math.min(6, Math.max(1, seviye))];
}

function prngOlustur(tohum) {
  let s = (Number(tohum) || 20270101) >>> 0;
  return function rastgele() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dalgaBilgisi(dalga) {
  if (dalga % 3 === 0) {
    return { tur: 'sinav', surtunme: AYAR.surtunme.sinav, ozCarpani: 1.0 };
  }
  if (dalga >= 4 && (dalga - 1) % 3 === 0) {
    return { tur: 'odul', surtunme: AYAR.surtunme.odul, ozCarpani: 1.25 };
  }
  return { tur: 'normal', surtunme: AYAR.surtunme.normal, ozCarpani: 1.0 };
}

export function hedefOzHesapla(dalga) {
  const temel = AYAR.hedefTemel;
  if (dalga < temel.length) return temel[dalga];
  return Math.round(temel[temel.length - 1] * Math.pow(AYAR.hedefBuyume, dalga - (temel.length - 1)));
}

function baslangicTamTorba() {
  return [
    { tur: 'kor', seviye: 1 },
    { tur: 'kor', seviye: 1 },
    { tur: 'kor', seviye: 1 },
    { tur: 'civa', seviye: 1 },
    { tur: 'civa', seviye: 1 },
    { tur: 'civa', seviye: 1 },
    { tur: 'demir', seviye: 1 },
    { tur: 'demir', seviye: 1 },
    { tur: 'miknatis', seviye: 1 },
    { tur: 'katalizor', seviye: 1 }
  ];
}

export function korumaliTorbaKaristir(kaynakTorba, tohum) {
  const rastgele = prngOlustur(tohum);
  const kopya = kaynakTorba.map((k, idx) => ({ tur: k.tur, seviye: k.seviye, _k: idx }));
  for (let i = kopya.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [kopya[i], kopya[j]] = [kopya[j], kopya[i]];
  }
  // Arka arkaya 4 özdeş türü engelle (Bag / Pity RNG garantisi)
  for (let i = 3; i < kopya.length; i++) {
    if (
      kopya[i].tur === kopya[i - 1].tur &&
      kopya[i].tur === kopya[i - 2].tur &&
      kopya[i].tur === kopya[i - 3].tur
    ) {
      const farkliIndeks = kopya.findIndex((x, idx) => idx > i && x.tur !== kopya[i].tur);
      const takasIndeks = farkliIndeks !== -1 ? farkliIndeks : kopya.findIndex((x) => x.tur !== kopya[i].tur);
      if (takasIndeks !== -1) {
        [kopya[i], kopya[takasIndeks]] = [kopya[takasIndeks], kopya[i]];
      }
    }
  }
  return kopya.map(({ tur, seviye }) => ({ tur, seviye }));
}

function muhurOlustur(kod, yuvaIndeksi) {
  const sablon = MUHUR_SABLONLARI[kod];
  const yuva = MUHUR_YUVASI[yuvaIndeksi % MUHUR_YUVASI.length];
  return {
    id: `m_${yuvaIndeksi}_${kod}`,
    kod,
    ad: sablon.ad,
    sembol: sablon.sembol,
    renkToken: sablon.renkToken,
    xNorm: yuva.xNorm,
    yNorm: yuva.yNorm,
    r: yuva.r,
    vurgu: 0,
    dalgaSayaci: 0
  };
}

// Kayıttan gelen mührü güncel yuva konumuna oturtur (eski kayıtlardaki eski konumlar tıkanma üretir).
export function muhurYuvayaOturt(kod, yuvaIndeksi, dalgaSayaci = 0) {
  if (!MUHUR_SABLONLARI[kod]) return null;
  const m = muhurOlustur(kod, yuvaIndeksi);
  m.dalgaSayaci = Number(dalgaSayaci) || 0;
  return m;
}

export function kivilcimBonusuYuzde(kivilcim) {
  return Math.min(50, Math.floor((kivilcim || 0) / 10) * 2);
}

function dalgaHazirla(oyun) {
  oyun.dalgaAtislari = [];
  const kip = dalgaBilgisi(oyun.dalga);
  oyun.kip = kip;
  oyun.hedefOz = oyun.oncekiHedef + hedefOzHesapla(oyun.dalga);
  oyun.torba = korumaliTorbaKaristir(oyun.tamTorba, oyun.tohum + oyun.dalga * 7919);
  const ekAtis = oyun.kaliciBonuslar.filter((k) => k === 'derin_kepce').length;
  const atisSayisi = Math.min(oyun.torba.length, 10 + ekAtis);
  oyun.torba = oyun.torba.slice(0, atisSayisi);
  oyun.kalanAtis = oyun.torba.length;
  oyun.aktifAtis = false;
  oyun.atisBekleme = 0;
  oyun.durgunSayac = 0;
  oyun.atisSure = 0;
  oyun.hedefSure = 0;
  oyun.zincirAdimi = 0;
  oyun.zincirCarpani = 1;
  oyun.sonAtisOz = 0;
  oyun.sonAtisHamOz = 0;
  oyun.dalgaEnUzunZincir = 0;
  const ekSarsma = oyun.muhurler.filter((m) => m.kod === 'koruk_halkasi').length;
  oyun.sarsmaHakki = 1 + ekSarsma;
  for (const m of oyun.muhurler) m.dalgaSayaci = 0;

  if (kip.tur === 'odul' && oyun.taslar.length < 8) {
    // Ödül dalgasında potada hazır 2 tohum taşı kaynar
    oyun.taslar.push(
      yeniTasNesnesi(oyun, 'demir', 1, -0.11, 0.74),
      yeniTasNesnesi(oyun, 'katalizor', 1, 0.11, 0.74)
    );
  }
  oyun.olaylar.push({ tur: 'dalga_basi', dalga: oyun.dalga, kip: kip.tur });
}

function yeniTasNesnesi(oyun, tur, seviye, x, y, vx = 0, vy = 0) {
  oyun.sonTasId += 1;
  return {
    id: oyun.sonTasId,
    tur,
    seviye,
    x,
    y,
    vx,
    vy,
    r: yaricapHesapla(seviye),
    olcek: 1.22,
    olcekHiz: 0,
    manyetikSure: tur === 'miknatis' ? 2.2 : 0,
    kopyalandi: false,
    dokundu: new Set()
  };
}

export function oyunOlustur({ tohum = 20270101, ocakKivilcimi = 0, enYuksekDalga = 1, enYuksekTekAtis = 0 } = {}) {
  const oyun = {
    tohum: Number(tohum) || 20270101,
    potaMerkezY: POTA_GEOMETRI.merkezY,
    potaYaricap: POTA_GEOMETRI.yaricap,
    agizY: POTA_GEOMETRI.agizY,
    nisanX: 0,
    dalga: 1,
    oz: 0,
    oncekiHedef: 0,
    hedefOz: hedefOzHesapla(1),
    eksikOz: 0,
    durum: 'oyun',
    sonTasId: 0,
    kullanilanAtis: 0,
    dalgaAtislari: [],
    atisKonumu: null,
    kalanAtis: 7,
    sarsmaHakki: 1,
    sarsmaSarsinti: 0,
    hitStop: 0,
    aktifAtis: false,
    atisBekleme: 0,
    durgunSayac: 0,
    atisSure: 0,
    hedefSure: 0,
    zincirAdimi: 0,
    zincirCarpani: 1,
    sonAtisOz: 0,
    sonAtisHamOz: 0,
    dalgaEnUzunZincir: 0,
    // Kalıcı ilerleme (koşular arasında korunur)
    enYuksekTekAtis,
    enYuksekDalga,
    ocakKivilcimi,
    // Bu koşunun değerleri
    kosuBasiRekorDalga: enYuksekDalga,
    kosuBasiRekorAtis: enYuksekTekAtis,
    kosuEnIyiAtis: 0,
    kosuYildiz: 0,
    dalgaYildizlari: {},
    sonYildiz: null,
    ozet: null,
    tamTorba: baslangicTamTorba(),
    torba: [],
    taslar: [],
    muhurler: [muhurOlustur('bakir_can', 0), muhurOlustur('bakir_can', 1)],
    kaliciBonuslar: [],
    secenekler: [],
    yakinCift: null,
    olaylar: [],
    ucanMetinler: [],
    halkalar: []
  };
  // Başlangıç torba testi için tam 10 taşlık ilk dizilimi hazır tut, ilk 10 taşın tamamı dalga 1'de çekilebilir olsun
  oyun.torba = korumaliTorbaKaristir(oyun.tamTorba, oyun.tohum);
  oyun.kalanAtis = oyun.torba.length;
  oyun.kip = dalgaBilgisi(1);
  return oyun;
}

export function yeniKosuBaslat(oyun, yeniTohum) {
  const kivilcim = oyun.ocakKivilcimi || 0;
  const rekorDalga = Math.max(oyun.enYuksekDalga || 1, oyun.dalga || 1);
  const rekorAtis = oyun.enYuksekTekAtis || 0;
  const taze = oyunOlustur({
    tohum: yeniTohum ?? oyun.tohum + 1,
    ocakKivilcimi: kivilcim,
    enYuksekDalga: rekorDalga,
    enYuksekTekAtis: rekorAtis
  });
  Object.assign(oyun, taze);
  return oyun;
}

// Önizleme ve ölçüm için oyunun bağımsız kopyası. Görsel efekt ve olay listeleri boş başlar.
export function oyunKlonla(oyun) {
  const k = { ...oyun };
  k.taslar = oyun.taslar.map((t) => ({ ...t, dokundu: new Set(t.dokundu) }));
  k.muhurler = oyun.muhurler.map((m) => ({ ...m }));
  k.torba = oyun.torba.map((t) => ({ ...t }));
  k.tamTorba = oyun.tamTorba.map((t) => ({ ...t }));
  k.kaliciBonuslar = [...oyun.kaliciBonuslar];
  k.secenekler = [...oyun.secenekler];
  k.dalgaYildizlari = { ...oyun.dalgaYildizlari };
  k.olaylar = [];
  k.ucanMetinler = [];
  k.halkalar = [];
  k.yakinCift = null;
  return k;
}

function ozEkle(oyun, tabanMiktar, x, y, etiket = '') {
  const harliBonus = 1 + oyun.kaliciBonuslar.filter((k) => k === 'harli_ocak').length * AYAR.harliOcak;
  const kipBonus = oyun.kip?.ozCarpani || 1;
  const kivilcimCarpani = 1 + kivilcimBonusuYuzde(oyun.ocakKivilcimi) / 100;
  const ham = Math.max(1, Math.round(tabanMiktar * oyun.zincirCarpani * harliBonus * kipBonus));
  const kazanilan = Math.max(1, Math.round(tabanMiktar * oyun.zincirCarpani * harliBonus * kipBonus * kivilcimCarpani));
  oyun.oz += kazanilan;
  oyun.sonAtisOz += kazanilan;
  // Rekorlar Ocak Kıvılcımı bonusu hariç tutulur, böylece koşular birbiriyle kıyaslanabilir.
  oyun.sonAtisHamOz = (oyun.sonAtisHamOz || 0) + ham;
  if (oyun.sonAtisHamOz > (oyun.kosuEnIyiAtis || 0)) oyun.kosuEnIyiAtis = oyun.sonAtisHamOz;
  if (oyun.sonAtisHamOz > oyun.enYuksekTekAtis) oyun.enYuksekTekAtis = oyun.sonAtisHamOz;
  oyun.ucanMetinler.push({ x, y, vy: -0.22, omur: 1.0, oz: kazanilan, carpan: oyun.zincirCarpani, etiket });
  return kazanilan;
}

export function tasBirak(oyun, hedefX = oyun.nisanX) {
  if (oyun.durum !== 'oyun' || oyun.torba.length === 0 || oyun.atisBekleme > 0 || oyun.oz >= oyun.hedefOz) {
    return false;
  }
  const sinirliX = Math.max(-0.3, Math.min(0.3, Number(hedefX) || 0));
  oyun.nisanX = sinirliX;
  if (oyun.aktifAtis) atisiBitir(oyun, false);
  const siradaki = oyun.torba.shift();
  oyun.kalanAtis = oyun.torba.length;
  oyun.kullanilanAtis += 1;
  oyun.atisKonumu = Math.round((sinirliX + 0.3) / 0.6 * 100);
  oyun.aktifAtis = true;
  oyun.atisBekleme = 0.26;
  oyun.durgunSayac = 0;
  oyun.atisSure = 0;
  oyun.zincirAdimi = 0;
  oyun.zincirCarpani = 1;
  oyun.sonAtisOz = 0;
  oyun.sonAtisHamOz = 0;

  for (const m of oyun.muhurler) {
    if (m.kod === 'prizma_civisi') m.atisBolu = false;
  }

  const tas = yeniTasNesnesi(oyun, siradaki.tur, siradaki.seviye, sinirliX, oyun.agizY, 0, 0.08);
  oyun.taslar.push(tas);
  oyun.olaylar.push({ tur: 'birak', x: tas.x, y: tas.y, tasTur: tas.tur, tasId: tas.id });
  return true;
}

// Sarsma yönlüdür ve aynı durumda hep aynı sonucu verir: her taş en yakın eşine doğru itilir.
// Eşi olmayan taş potanın ortasına doğru itilir. Rastgelelik yoktur.
export function potayiSars(oyun) {
  if (oyun.durum !== 'oyun' || oyun.sarsmaHakki <= 0 || oyun.taslar.length === 0) return false;
  if (oyun.aktifAtis) atisiBitir(oyun, false);
  oyun.sarsmaHakki -= 1;
  oyun.atisKonumu = null;
  oyun.sarsmaSarsinti = 1.0;
  oyun.aktifAtis = true;
  oyun.durgunSayac = 0;
  oyun.atisSure = 0;
  oyun.zincirAdimi = 0;
  oyun.sonAtisOz = 0;
  oyun.sonAtisHamOz = 0;
  oyun.zincirCarpani = Math.max(1, 1.25);

  const itkiler = oyun.taslar.map((tas) => {
    let es = null;
    let enKisa = Infinity;
    for (const diger of oyun.taslar) {
      if (diger.id === tas.id || !birlesebilirMi(tas, diger)) continue;
      const mes = Math.hypot(diger.x - tas.x, diger.y - tas.y);
      if (mes < enKisa) {
        enKisa = mes;
        es = diger;
      }
    }
    const hedefX = es ? es.x : 0;
    const fark = hedefX - tas.x;
    const yon = Math.abs(fark) < 0.01 ? 0 : Math.sign(fark);
    return { vx: yon * AYAR.sarsmaYatay, vy: -AYAR.sarsmaYukari - (es ? 0.06 : 0) };
  });
  oyun.taslar.forEach((tas, i) => {
    tas.vx = itkiler[i].vx;
    tas.vy = itkiler[i].vy;
    tas.olcek = 1.24;
    if (tas.tur === 'miknatis') tas.manyetikSure = 1.8;
  });
  oyun.halkalar.push({ x: 0, y: oyun.potaMerkezY + 0.12, r: 0.08, maksR: 0.42, omur: 1, renkToken: '--vurgu-altin' });
  oyun.olaylar.push({ tur: 'sarsma' });
  return true;
}

function birlesebilirMi(a, b) {
  if (a.seviye !== b.seviye || a.seviye >= 6) return false;
  if (a.tur === b.tur) return true;
  return a.tur === 'katalizor' || b.tur === 'katalizor';
}

export function enYakinCiftiBul(oyun) {
  let enIyi = null;
  let enKisa = Infinity;
  for (let i = 0; i < oyun.taslar.length; i++) {
    for (let j = i + 1; j < oyun.taslar.length; j++) {
      const a = oyun.taslar[i];
      const b = oyun.taslar[j];
      if (!birlesebilirMi(a, b)) continue;
      const mesafe = Math.hypot(a.x - b.x, a.y - b.y) - (a.r + b.r);
      if (mesafe < enKisa) {
        enKisa = mesafe;
        enIyi = [a, b];
      }
    }
  }
  return enIyi;
}

function komsuKatalizorCarpani(oyun, x, y, haricId1, haricId2) {
  let carpan = 1;
  for (const t of oyun.taslar) {
    if (t.id === haricId1 || t.id === haricId2) continue;
    if (t.tur === 'katalizor' && Math.hypot(t.x - x, t.y - y) < t.r + 0.18) {
      carpan *= 1.45;
    }
  }
  return carpan;
}

function muhurTepkimesi(oyun, tas, muhur, yeniTaslar) {
  if (!tas.dokundu) tas.dokundu = new Set();
  if (tas.dokundu.has(muhur.id)) return false;
  tas.dokundu.add(muhur.id);
  muhur.vurgu = 1.0;
  tas.olcek = 1.25;
  oyun.zincirAdimi += 1;

  const demirKati = tas.tur === 'demir' ? 2 : 1;

  if (muhur.kod === 'bakir_can') {
    oyun.zincirCarpani += 0.35 * demirKati;
    ozEkle(oyun, 16 * demirKati, muhur.xNorm, muhur.yNorm, 'bakir_can');
  } else if (muhur.kod === 'prizma_civisi') {
    oyun.zincirCarpani += 0.25;
    ozEkle(oyun, 12, muhur.xNorm, muhur.yNorm, 'prizma_civisi');
    if (!muhur.atisBolu && oyun.taslar.length + yeniTaslar.length < 22) {
      muhur.atisBolu = true;
      const kopya = yeniTasNesnesi(
        oyun,
        tas.tur,
        tas.seviye,
        Math.max(-0.3, Math.min(0.3, muhur.xNorm + (tas.x >= muhur.xNorm ? -0.06 : 0.06))),
        muhur.yNorm + 0.05,
        -tas.vx * 0.8,
        -0.22
      );
      kopya.dokundu.add(muhur.id);
      yeniTaslar.push(kopya);
    }
  } else if (muhur.kod === 'koruk_halkasi') {
    tas.vy = -0.58;
    oyun.zincirCarpani += 0.3;
    ozEkle(oyun, 14, muhur.xNorm, muhur.yNorm, 'koruk_halkasi');
  } else if (muhur.kod === 'cekim_pimi') {
    oyun.zincirCarpani += 0.25;
    ozEkle(oyun, 12, muhur.xNorm, muhur.yNorm, 'cekim_pimi');
    for (const diger of oyun.taslar) {
      if (diger.id !== tas.id && birlesebilirMi(tas, diger)) {
        diger.vx += (tas.x - diger.x) * 1.6;
        diger.vy += (tas.y - diger.y) * 1.6;
      }
    }
  } else if (muhur.kod === 'altin_cember') {
    if (muhur.dalgaSayaci < 2 && tas.seviye < 6) {
      muhur.dalgaSayaci += 1;
      tas.seviye += 1;
      tas.r = yaricapHesapla(tas.seviye);
      tas.olcek = 1.3;
    }
    oyun.zincirCarpani += 0.4;
    ozEkle(oyun, 20, muhur.xNorm, muhur.yNorm, 'altin_cember');
  }

  // Cıva taşı ilk mühür çarpışmasında kıvılcım kopyası doğurur
  if (tas.tur === 'civa' && !tas.kopyalandi && oyun.taslar.length + yeniTaslar.length < 22) {
    tas.kopyalandi = true;
    const yavru = yeniTasNesnesi(oyun, 'civa', 1, tas.x * 0.7, tas.y + 0.04, -tas.vx * 0.65, -0.18);
    yavru.kopyalandi = true;
    yavru.dokundu.add(muhur.id);
    yeniTaslar.push(yavru);
  }

  oyun.halkalar.push({ x: muhur.xNorm, y: muhur.yNorm, r: 0.03, maksR: 0.14, omur: 1, renkToken: muhur.renkToken });
  oyun.olaylar.push({
    tur: 'muhur',
    adim: oyun.zincirAdimi,
    x: muhur.xNorm,
    y: muhur.yNorm,
    muhurId: muhur.id,
    kod: muhur.kod,
    tasId: tas.id
  });
  return true;
}

function secenekleriUret(oyun) {
  const rastgele = prngOlustur(oyun.tohum + oyun.dalga * 4099);
  const havuz = [];

  if (oyun.muhurler.length < MUHUR_YUVASI.length) {
    for (const kod of ['prizma_civisi', 'koruk_halkasi', 'cekim_pimi', 'altin_cember', 'bakir_can']) {
      havuz.push({ tip: 'muhur', kod, ad: MUHUR_SABLONLARI[kod].ad });
    }
  }

  havuz.push(
    { tip: 'torba', kod: 'katalizor_asisi', ad: 'Katalizör Aşısı' },
    { tip: 'torba', kod: 'kor_harmani', ad: 'Kor Harmanı' },
    { tip: 'torba', kod: 'civa_damlasi', ad: 'Cıva Damlası' },
    { tip: 'kural', kod: 'harli_ocak', ad: 'Harlı Ocak' },
    { tip: 'kural', kod: 'derin_kepce', ad: 'Derin Kepçe' }
  );

  for (let i = havuz.length - 1; i > 0; i--) {
    const j = Math.floor(rastgele() * (i + 1));
    [havuz[i], havuz[j]] = [havuz[j], havuz[i]];
  }
  return havuz.slice(0, 3);
}

export function sinerjiSec(oyun, secenekIndeksi) {
  if (oyun.durum !== 'secim') return false;
  const secim = oyun.secenekler[secenekIndeksi];
  if (!secim) return false;

  if (secim.tip === 'muhur' && oyun.muhurler.length < MUHUR_YUVASI.length) {
    oyun.muhurler.push(muhurOlustur(secim.kod, oyun.muhurler.length));
  } else if (secim.tip === 'torba') {
    if (secim.kod === 'katalizor_asisi') {
      oyun.tamTorba.push({ tur: 'katalizor', seviye: 1 }, { tur: 'katalizor', seviye: 1 });
    } else if (secim.kod === 'kor_harmani') {
      oyun.tamTorba.push({ tur: 'kor', seviye: 2 }, { tur: 'kor', seviye: 2 });
    } else if (secim.kod === 'civa_damlasi') {
      oyun.tamTorba.push({ tur: 'civa', seviye: 1 }, { tur: 'civa', seviye: 1 });
    }
  } else if (secim.tip === 'kural') {
    oyun.kaliciBonuslar.push(secim.kod);
  }

  oyun.oncekiHedef = oyun.oz;
  oyun.dalga += 1;
  if (oyun.dalga > oyun.enYuksekDalga) oyun.enYuksekDalga = oyun.dalga;
  oyun.secenekler = [];
  oyun.durum = 'oyun';

  // Potada çok taş biriktiyse en yüksek seviyeli taşlar korunur, kalanı ayıklanır. Oyuncuya bildirilir.
  const sinir = AYAR.dalgaBasiTasSiniri;
  if (oyun.taslar.length > sinir) {
    const adet = oyun.taslar.length - sinir;
    oyun.taslar.sort((a, b) => b.seviye - a.seviye);
    oyun.taslar.length = sinir;
    oyun.olaylar.push({ tur: 'ayiklama', adet, neden: 'dalga_basi' });
  }
  dalgaHazirla(oyun);
  return true;
}

// Atış bittiğinde: sonuç olayı, ağız çizgisi üstünde kalan taşların ayıklanması, zincirin sıfırlanması.
function atisiBitir(oyun, tasmaDenetle = true) {
  if (!oyun.aktifAtis) return;
  oyun.aktifAtis = false;
  oyun.durgunSayac = 0;
  oyun.atisSure = 0;
  oyun.sonTamamlananAtisOz = oyun.sonAtisOz;
  oyun.sonTamamlananZincir = oyun.zincirAdimi;
  if (oyun.zincirAdimi > (oyun.dalgaEnUzunZincir || 0)) oyun.dalgaEnUzunZincir = oyun.zincirAdimi;
  // Önizleme kopyasının asıl oyuna atış eklememesi için yeni dizi oluştur.
  oyun.dalgaAtislari = [...oyun.dalgaAtislari, { x: oyun.atisKonumu, oz: oyun.sonAtisOz, zincir: oyun.zincirAdimi }];
  oyun.olaylar.push({ tur: 'atis_sonu', oz: oyun.sonAtisOz, zincir: oyun.zincirAdimi });

  if (tasmaDenetle) {
    // Güvenlik ağı: hiçbir taş ağız çizgisinin üstünde durulamaz. Hızla düşen taş sayılmaz.
    const once = oyun.taslar.length;
    oyun.taslar = oyun.taslar.filter((t) => t.y >= AGIZ_CIZGI_Y || t.vy > 0.2);
    const adet = once - oyun.taslar.length;
    if (adet > 0) oyun.olaylar.push({ tur: 'ayiklama', adet, neden: 'tasma' });
  }
  oyun.zincirCarpani = 1;
  oyun.zincirAdimi = 0;
}

export function kosuOzetiUret(oyun) {
  return {
    dalga: oyun.dalga,
    oz: oyun.oz,
    enIyiAtis: oyun.kosuEnIyiAtis || 0,
    yildiz: oyun.kosuYildiz || 0,
    oncekiRekorDalga: oyun.kosuBasiRekorDalga || 1,
    oncekiRekorAtis: oyun.kosuBasiRekorAtis || 0,
    yeniDalgaRekoru: oyun.dalga > (oyun.kosuBasiRekorDalga || 1),
    yeniAtisRekoru: (oyun.kosuEnIyiAtis || 0) > (oyun.kosuBasiRekorAtis || 0),
    kivilcimBonusu: kivilcimBonusuYuzde(oyun.ocakKivilcimi)
  };
}

// Nişan önizlemesi: atışı oyunun kopyasında aynı fizik motoruyla oynatır.
// Yörüngeyi ilk mühür temasına kadar, çarpılacak mührü ve birleşilecek eş taşı döndürür. Oyunu değiştirmez.
// Önizleme işi parça parça yürütülebilir. Böylece kalabalık potada tek kare uzun sürmez.
// Sonuç, kaç parçada hesaplandığından bağımsızdır.
export function atisOnizleBaslat(oyun, hedefX = oyun.nisanX, { maksKare = 130, muhurSonrasiKare = 50 } = {}) {
  if (oyun.durum !== 'oyun' || oyun.torba.length === 0 || oyun.oz >= oyun.hedefOz) return null;
  const k = oyunKlonla(oyun);
  k.atisBekleme = 0;
  if (!tasBirak(k, hedefX)) return null;
  const id = k.sonTasId;
  k.olaylar.length = 0;
  const sonuc = {
    x: k.nisanX,
    noktalar: [{ x: k.nisanX, y: k.agizY }],
    ilkMuhurId: null,
    ilkMuhurKod: null,
    esTasId: null,
    esTas: null
  };
  let muhurKaresi = -1;
  let n = 0;
  const is = {
    bitti: false,
    sonuc,
    // En çok "adet" fizik adımı yürütür. İş bitince true döner.
    ilerle(adet = maksKare) {
      for (let i = 0; i < adet && !is.bitti; i++, n++) {
        if (n >= maksKare) {
          is.bitti = true;
          break;
        }
        potaAdimi(k, 1 / 60);
        let birlesti = false;
        for (const e of k.olaylar) {
          if (e.tur === 'muhur' && e.tasId === id && !sonuc.ilkMuhurId) {
            sonuc.ilkMuhurId = e.muhurId;
            sonuc.ilkMuhurKod = e.kod;
            muhurKaresi = n;
          } else if (e.tur === 'birlesme' && (e.a.id === id || e.b.id === id)) {
            const es = e.a.id === id ? e.b : e.a;
            sonuc.esTasId = es.id;
            sonuc.esTas = { tur: es.tur, seviye: es.seviye };
            birlesti = true;
          }
        }
        k.olaylar.length = 0;
        const tas = k.taslar.find((t) => t.id === id);
        if (tas && muhurKaresi < 0 && !birlesti && n % 2 === 1) sonuc.noktalar.push({ x: tas.x, y: tas.y });
        if ((muhurKaresi === n || birlesti) && tas) sonuc.noktalar.push({ x: tas.x, y: tas.y });
        if (birlesti || !tas || k.durum !== 'oyun' || !k.aktifAtis) is.bitti = true;
        else if (muhurKaresi >= 0 && n - muhurKaresi >= muhurSonrasiKare) is.bitti = true;
      }
      if (n >= maksKare) is.bitti = true;
      return is.bitti;
    }
  };
  return is;
}

export function atisOnizle(oyun, hedefX = oyun.nisanX, secenek = {}) {
  const is = atisOnizleBaslat(oyun, hedefX, secenek);
  if (!is) return null;
  is.ilerle(Infinity);
  return is.sonuc;
}

export function potaAdimi(oyun, dt = 1 / 60) {
  const guvenliDt = Math.min(0.035, Math.max(0.001, dt));

  // Görsel efekt ömürlerini ilerlet
  for (let i = oyun.ucanMetinler.length - 1; i >= 0; i--) {
    const m = oyun.ucanMetinler[i];
    m.y += m.vy * guvenliDt;
    m.omur -= guvenliDt * 1.15;
    if (m.omur <= 0) oyun.ucanMetinler.splice(i, 1);
  }
  for (let i = oyun.halkalar.length - 1; i >= 0; i--) {
    const h = oyun.halkalar[i];
    h.r += (h.maksR - h.r) * Math.min(1, guvenliDt * 9);
    h.omur -= guvenliDt * 2.1;
    if (h.omur <= 0) oyun.halkalar.splice(i, 1);
  }
  for (const m of oyun.muhurler) {
    if (m.vurgu > 0) m.vurgu = Math.max(0, m.vurgu - guvenliDt * 3.2);
  }
  if (oyun.sarsmaSarsinti > 0) {
    oyun.sarsmaSarsinti = Math.max(0, oyun.sarsmaSarsinti - guvenliDt * 4.5);
  }

  if (oyun.durum !== 'oyun') return;

  if (oyun.atisBekleme > 0) {
    oyun.atisBekleme = Math.max(0, oyun.atisBekleme - guvenliDt);
  }

  if (oyun.hitStop > 0) {
    oyun.hitStop = Math.max(0, oyun.hitStop - guvenliDt);
    return;
  }

  const altAdim = 4;
  const h = guvenliDt / altAdim;
  const yercekimi = 1.68;
  const surtunme = oyun.kip?.surtunme || AYAR.surtunme.normal;
  const dinlenme = AYAR.dinlenmeHizi;
  const G = POTA_GEOMETRI;

  for (const tas of oyun.taslar) {
    tas.ox = tas.x;
    tas.oy = tas.y;
  }

  for (let adim = 0; adim < altAdim; adim++) {
    const silinecek = new Set();
    const eklenecek = [];

    for (const tas of oyun.taslar) {
      if (!tas.dokundu) tas.dokundu = new Set();
      tas.r = tas.r || yaricapHesapla(tas.seviye);
      tas.vy += yercekimi * h;
      tas.vx *= surtunme;
      tas.vy *= surtunme;

      // Mıknatıs çekimi
      if (tas.manyetikSure > 0) {
        tas.manyetikSure = Math.max(0, tas.manyetikSure - h);
        for (const diger of oyun.taslar) {
          if (diger.id === tas.id) continue;
          if (diger.tur === 'demir' || birlesebilirMi(tas, diger)) {
            const dx = tas.x - diger.x;
            const dy = tas.y - diger.y;
            const mes = Math.hypot(dx, dy) || 0.001;
            if (mes < 0.42) {
              diger.vx += (dx / mes) * 1.15 * h;
              diger.vy += (dy / mes) * 1.15 * h;
            }
          }
        }
      }

      tas.x += tas.vx * h;
      tas.y += tas.vy * h;

      // Yay ölçek esnemesi
      const olcekFark = 1 - (tas.olcek || 1);
      tas.olcekHiz = ((tas.olcekHiz || 0) + olcekFark * 140 * h) * 0.82;
      tas.olcek = (tas.olcek || 1) + tas.olcekHiz * h * 8;

      // Pota çeperi çarpışması (üst boğaz + alt küresel kazan)
      const elBilgi = ELEMENTLER[tas.tur] || ELEMENTLER.kor;
      if (tas.y < G.bogazAltY) {
        const agizSinir = G.bogazYari - tas.r;
        if (tas.x < -agizSinir) {
          tas.x = -agizSinir;
          tas.vx = Math.abs(tas.vx) * elBilgi.esneklik;
        } else if (tas.x > agizSinir) {
          tas.x = agizSinir;
          tas.vx = -Math.abs(tas.vx) * elBilgi.esneklik;
        }
      }

      const dyMerkez = tas.y - oyun.potaMerkezY;
      const mesMerkez = Math.hypot(tas.x, dyMerkez);
      const izinliR = oyun.potaYaricap - tas.r;
      if (tas.y >= oyun.potaMerkezY - 0.22 && mesMerkez > izinliR && mesMerkez > 0.0001) {
        const nx = tas.x / mesMerkez;
        const ny = dyMerkez / mesMerkez;
        tas.x = nx * izinliR;
        tas.y = oyun.potaMerkezY + ny * izinliR;
        const normalHiz = tas.vx * nx + tas.vy * ny;
        if (normalHiz > 0) {
          // Dinlenme eşiğinin altındaki temas sekmez. Yığının sonsuza dek titremesini önler.
          const e = normalHiz > dinlenme ? elBilgi.esneklik : 0;
          tas.vx -= (1 + e) * normalHiz * nx;
          tas.vy -= (1 + e) * normalHiz * ny;
          // Teğet sürtünme ile kazanın tabanına tatlı yuvarlanma
          const tx = -ny;
          const ty = nx;
          const tegetHiz = tas.vx * tx + tas.vy * ty;
          tas.vx -= tegetHiz * 0.04 * tx;
          tas.vy -= tegetHiz * 0.04 * ty;
        }
      }

      // Üst tavan taşma koruması
      if (tas.y < G.tavanY + tas.r) {
        tas.y = G.tavanY + tas.r;
        if (tas.vy < 0) tas.vy *= -0.35;
      }

      // Duvar mühürleriyle fiziksel çarpışma
      for (const muhur of oyun.muhurler) {
        const dx = tas.x - muhur.xNorm;
        const dy = tas.y - muhur.yNorm;
        const mes = Math.hypot(dx, dy);
        const minMes = tas.r + muhur.r;
        if (mes < minMes && mes > 0.0001) {
          const nx = dx / mes;
          const ny = dy / mes;
          tas.x = muhur.xNorm + nx * minMes;
          tas.y = muhur.yNorm + ny * minMes;
          const vn = tas.vx * nx + tas.vy * ny;
          if (vn < 0) {
            const sert = vn < -dinlenme;
            const e = sert ? 0.75 : 0;
            tas.vx -= (1 + e) * vn * nx;
            tas.vy -= (1 + e) * vn * ny;
            // Mührün tam tepesinde dengede kalmayı önler: sert çarpmada yana seker, yavaş temasta yana kayar.
            if (Math.abs(nx) < 0.08 && ny < 0) {
              const yon = tas.id % 2 === 0 ? 1 : -1;
              if (sert) tas.vx += yon * 0.16;
              else tas.x += yon * 0.002;
            }
          }
          muhurTepkimesi(oyun, tas, muhur, eklenecek);
        }
      }
    }

    // Taş - taş çarpışmaları ve sinerjik birleşmeler
    for (let i = 0; i < oyun.taslar.length; i++) {
      const a = oyun.taslar[i];
      if (silinecek.has(a.id)) continue;
      for (let j = i + 1; j < oyun.taslar.length; j++) {
        const b = oyun.taslar[j];
        if (silinecek.has(b.id)) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const mes = Math.hypot(dx, dy);
        const minMes = a.r + b.r;

        if (mes < minMes) {
          if (birlesebilirMi(a, b)) {
            silinecek.add(a.id);
            silinecek.add(b.id);
            const yeniTur = a.tur === 'katalizor' ? (b.tur === 'katalizor' ? 'kor' : b.tur) : a.tur;
            const katalizorVar = a.tur === 'katalizor' || b.tur === 'katalizor';
            const yeniSeviye = Math.min(6, a.seviye + 1);
            const mx = (a.x + b.x) * 0.5;
            const my = (a.y + b.y) * 0.5;

            const birlesmis = yeniTasNesnesi(
              oyun,
              yeniTur,
              yeniSeviye,
              mx,
              my,
              (a.vx + b.vx) * 0.45,
              Math.min(-0.14, (a.vy + b.vy) * 0.4 - 0.12)
            );
            birlesmis.olcek = 1.38;
            eklenecek.push(birlesmis);

            oyun.zincirAdimi += 1;
            oyun.zincirCarpani += katalizorVar ? AYAR.zincirKatalizor : AYAR.zincirBirlesme;
            const komsuCarpan = komsuKatalizorCarpani(oyun, mx, my, a.id, b.id);
            const taban = SEVIYE_TABAN_OZ[yeniSeviye] * (katalizorVar ? 1.65 : 1) * komsuCarpan;
            ozEkle(oyun, taban, mx, my, yeniTur);

            const renkToken = ELEMENTLER[yeniTur].renkToken;
            oyun.halkalar.push({ x: mx, y: my, r: birlesmis.r * 0.6, maksR: birlesmis.r * 2.5, omur: 1, renkToken });
            oyun.olaylar.push({
              tur: 'birlesme',
              seviye: yeniSeviye,
              adim: oyun.zincirAdimi,
              x: mx,
              y: my,
              a: { id: a.id, tur: a.tur, seviye: a.seviye },
              b: { id: b.id, tur: b.tur, seviye: b.seviye },
              yeniId: birlesmis.id
            });

            // Vuruş duraklaması zincir uzadıkça ve taş büyüdükçe uzar, büyük an küçükten ayrılır.
            if (yeniSeviye >= 3 || oyun.zincirAdimi >= 3) {
              oyun.hitStop =
                AYAR.hitStopTaban +
                AYAR.hitStopZincir * Math.min(4, Math.max(0, oyun.zincirAdimi - 2)) +
                (yeniSeviye >= 4 ? AYAR.hitStopBuyuk : 0);
            }

            // Kor birleşmesi termal şok dalgası yayar ve komşuları zıplatır
            if (yeniTur === 'kor') {
              for (const k of oyun.taslar) {
                if (k.id === a.id || k.id === b.id) continue;
                const sdx = k.x - mx;
                const sdy = k.y - my;
                const sm = Math.hypot(sdx, sdy) || 0.01;
                if (sm < 0.34) {
                  const itki = (0.36 - sm) * 1.65;
                  k.vx += (sdx / sm) * itki;
                  k.vy += (sdy / sm) * itki - 0.14;
                }
              }
              oyun.olaylar.push({ tur: 'sok', x: mx, y: my });
            }
            break;
          }

          // Fiziksel esnek itme
          const nx = mes > 0.0001 ? dx / mes : 1;
          const ny = mes > 0.0001 ? dy / mes : 0;
          const girme = minMes - (mes || 0.0001);
          const ka = (ELEMENTLER[a.tur] || ELEMENTLER.kor).kutle * a.seviye;
          const kb = (ELEMENTLER[b.tur] || ELEMENTLER.kor).kutle * b.seviye;
          const toplamK = ka + kb;

          a.x -= nx * girme * (kb / toplamK);
          a.y -= ny * girme * (kb / toplamK);
          b.x += nx * girme * (ka / toplamK);
          b.y += ny * girme * (ka / toplamK);
          // Tam üst üste binen taşlar dengede kule kurmasın: üstteki taş yana kayar (rastgelelik yok).
          if (Math.abs(nx) < 0.05) {
            const ust = ny > 0 ? a : b;
            ust.x += (ust.id % 2 === 0 ? 1 : -1) * 0.002;
          }

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const normalHiz = rvx * nx + rvy * ny;
          if (normalHiz < 0) {
            const esneklik =
              normalHiz < -dinlenme
                ? Math.min((ELEMENTLER[a.tur] || ELEMENTLER.kor).esneklik, (ELEMENTLER[b.tur] || ELEMENTLER.kor).esneklik)
                : 0;
            const jDarbe = (-(1 + esneklik) * normalHiz) / (1 / ka + 1 / kb);
            a.vx -= (jDarbe / ka) * nx;
            a.vy -= (jDarbe / ka) * ny;
            b.vx += (jDarbe / kb) * nx;
            b.vy += (jDarbe / kb) * ny;
          }
        }
      }
    }

    if (silinecek.size > 0 || eklenecek.length > 0) {
      oyun.taslar = oyun.taslar.filter((t) => !silinecek.has(t.id)).concat(eklenecek);
    }
  }

  // Sıkışan yavaş taşın hızı gerçek yer değiştirmesine indirilir. Böylece yığın içinde biriken
  // hayalet hız atışın durulmasını geciktirmez. Hızlı taşlara ve sekmelere dokunmaz.
  for (const tas of oyun.taslar) {
    if (tas.ox === undefined) continue;
    const hiz = Math.hypot(tas.vx, tas.vy);
    if (hiz < 0.18) {
      const gx = (tas.x - tas.ox) / guvenliDt;
      const gy = (tas.y - tas.oy) / guvenliDt;
      if (Math.hypot(gx, gy) < hiz) {
        tas.vx = gx;
        tas.vy = gy;
      }
    }
  }

  // Durulma denetimi: hız eşiği, uzun atışta artan sönüm, en uzun atış süresi ve hedef dolunca kısa bekleme.
  if (oyun.aktifAtis) {
    oyun.atisSure = (oyun.atisSure || 0) + guvenliDt;
    if (oyun.oz >= oyun.hedefOz) oyun.hedefSure = (oyun.hedefSure || 0) + guvenliDt;
    if (oyun.atisSure > AYAR.sonumBaslangic) {
      for (const t of oyun.taslar) {
        t.vx *= AYAR.sonumCarpani;
        t.vy *= AYAR.sonumCarpani;
      }
    }
    const enYuksekHiz = oyun.taslar.reduce((maks, t) => Math.max(maks, Math.hypot(t.vx, t.vy)), 0);
    if (enYuksekHiz < AYAR.durulmaHizi) oyun.durgunSayac += guvenliDt;
    else oyun.durgunSayac = 0;
    if (
      oyun.durgunSayac >= AYAR.durulmaSuresi ||
      oyun.atisSure >= AYAR.enUzunAtis ||
      (oyun.hedefSure || 0) >= AYAR.hedefSonrasiBekleme
    ) {
      atisiBitir(oyun, true);
    }
  }

  // Dalga geçişi veya şeffaf kayıp analizi (sarsma hakkı duruyorsa oyuncuya son kurtarma şansı tanınır)
  if (!oyun.aktifAtis) {
    if (oyun.taslar.some((t) => t.y < AGIZ_CIZGI_Y && t.vy <= 0.2)) {
      const once = oyun.taslar.length;
      oyun.taslar = oyun.taslar.filter((t) => t.y >= AGIZ_CIZGI_Y || t.vy > 0.2);
      oyun.olaylar.push({ tur: 'ayiklama', adet: once - oyun.taslar.length, neden: 'tasma' });
    }
    if (oyun.oz >= oyun.hedefOz) {
      oyun.durum = 'secim';
      oyun.hedefSure = 0;
      oyun.secenekler = secenekleriUret(oyun);
      oyun.yakinCift = null;
      const sonuc = yildizHesapla({ kalanAtis: oyun.kalanAtis, enUzunZincir: oyun.dalgaEnUzunZincir || 0 });
      oyun.sonYildiz = { dalga: oyun.dalga, ...sonuc, kalanAtis: oyun.kalanAtis, enUzunZincir: oyun.dalgaEnUzunZincir || 0 };
      oyun.kosuYildiz = (oyun.kosuYildiz || 0) + sonuc.yildiz;
      oyun.dalgaYildizlari[oyun.dalga] = Math.max(oyun.dalgaYildizlari[oyun.dalga] || 0, sonuc.yildiz);
      oyun.olaylar.push({ tur: 'dalga_tamam', dalga: oyun.dalga, yildiz: sonuc.yildiz });
    } else if (oyun.kalanAtis <= 0 && (oyun.sarsmaHakki <= 0 || oyun.taslar.length === 0)) {
      oyun.durum = 'kayip';
      oyun.eksikOz = Math.max(1, Math.round(oyun.hedefOz - oyun.oz));
      oyun.ozet = kosuOzetiUret(oyun);
      const kazanilanKivilcim = Math.max(6, Math.round(oyun.oz * 0.06 + oyun.dalga * 5));
      oyun.ocakKivilcimi = (oyun.ocakKivilcimi || 0) + kazanilanKivilcim;
      oyun.sonKivilcim = kazanilanKivilcim;
      oyun.yakinCift = enYakinCiftiBul(oyun);
      oyun.olaylar.push({ tur: 'kayip', eksikOz: oyun.eksikOz });
    }
  }
}
