// POTA çekirdek fizik, korumalı torba RNG ve sinerji motoru (saf ES modülü)

export const ELEMENTLER = {
  kor: {
    ad: 'Kor',
    sembol: '▲',
    renkToken: '--el-kor',
    vurguToken: '--el-kor-vurgu',
    kutle: 1.0,
    esneklik: 0.56,
    aciklama: 'Birleşince şok dalgası yayar ve komşu taşları zıplatır.'
  },
  civa: {
    ad: 'Cıva',
    sembol: '●',
    renkToken: '--el-civa',
    vurguToken: '--el-civa-vurgu',
    kutle: 0.88,
    esneklik: 0.74,
    aciklama: 'İlk duvar mührü sekmesinde ek bir Cıva kıvılcımı doğurur.'
  },
  demir: {
    ad: 'Demir',
    sembol: '◆',
    renkToken: '--el-demir',
    vurguToken: '--el-demir-vurgu',
    kutle: 1.42,
    esneklik: 0.46,
    aciklama: 'Ağır gövdesiyle duvar mühürlerini iki kat güçlü çalar.'
  },
  miknatis: {
    ad: 'Mıknatıs',
    sembol: '✦',
    renkToken: '--el-miknatis',
    vurguToken: '--el-miknatis-vurgu',
    kutle: 1.12,
    esneklik: 0.54,
    aciklama: 'Potadaki Demir ve eş seviye taşları kendine çeker.'
  },
  katalizor: {
    ad: 'Katalizör',
    sembol: '★',
    renkToken: '--el-katalizor',
    vurguToken: '--el-katalizor-vurgu',
    kutle: 0.96,
    esneklik: 0.64,
    aciklama: 'Aynı seviyedeki her taşla birleşir ve özü 1,65 katlar.'
  }
};

export const MUHUR_SABLONLARI = {
  bakir_can: {
    kod: 'bakir_can',
    ad: 'Bakır Çan',
    sembol: '🔔',
    renkToken: '--muhur-can',
    aciklama: 'Çarpan taşa +16 öz ve +0,35 zincir çarpanı verir.'
  },
  prizma_civisi: {
    kod: 'prizma_civisi',
    ad: 'Prizma Çivisi',
    sembol: '◇',
    renkToken: '--muhur-prizma',
    aciklama: 'Her atışta ilk çarpan taşı iki eş parçaya böler.'
  },
  koruk_halkasi: {
    kod: 'koruk_halkasi',
    ad: 'Körük Halkası',
    sembol: '⇑',
    renkToken: '--muhur-koruk',
    aciklama: 'Taşı yukarı fırlatır ve her dalgada +1 sarsma hakkı verir.'
  },
  cekim_pimi: {
    kod: 'cekim_pimi',
    ad: 'Çekim Pimi',
    sembol: '⊕',
    renkToken: '--muhur-cekim',
    aciklama: 'Çarpınca potadaki eş taşları birbirine doğru çeker.'
  },
  altin_cember: {
    kod: 'altin_cember',
    ad: 'Altın Çember',
    sembol: '☼',
    renkToken: '--muhur-altin',
    aciklama: 'Her dalgada çarpan ilk 2 taşı bir üst seviyeye yükseltir.'
  }
};

const MUHUR_YUVASI = [
  { xNorm: -0.22, yNorm: 0.42 },
  { xNorm: 0.22, yNorm: 0.42 },
  { xNorm: 0.0, yNorm: 0.36 },
  { xNorm: -0.27, yNorm: 0.58 },
  { xNorm: 0.27, yNorm: 0.58 }
];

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
    return {
      tur: 'sinav',
      etiket: 'Usta Sınavı · Yoğun Kıvam',
      surtunme: 0.986,
      ozCarpani: 1.0
    };
  }
  if (dalga >= 4 && (dalga - 1) % 3 === 0) {
    return {
      tur: 'odul',
      etiket: 'Altın Kaynama · +%25 Öz',
      surtunme: 0.994,
      ozCarpani: 1.25
    };
  }
  return {
    tur: 'normal',
    etiket: 'Simya Ocağı',
    surtunme: 0.992,
    ozCarpani: 1.0
  };
}

function hedefOzHesapla(dalga) {
  const temel = [0, 190, 420, 760, 1180, 1750, 2500];
  if (dalga < temel.length) return temel[dalga];
  return Math.round(2500 * Math.pow(1.42, dalga - 6));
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
    aciklama: sablon.aciklama,
    xNorm: yuva.xNorm,
    yNorm: yuva.yNorm,
    r: 0.048,
    vurgu: 0,
    dalgaSayaci: 0
  };
}

export function kivilcimBonusuYuzde(kivilcim) {
  return Math.min(50, Math.floor((kivilcim || 0) / 10) * 2);
}

function dalgaHazirla(oyun) {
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
  oyun.zincirAdimi = 0;
  oyun.zincirCarpani = 1;
  oyun.sonAtisOz = 0;
  const ekSarsma = oyun.muhurler.filter((m) => m.kod === 'koruk_halkasi').length;
  oyun.sarsmaHakki = 1 + ekSarsma;
  for (const m of oyun.muhurler) m.dalgaSayaci = 0;

  if (kip.tur === 'odul' && oyun.taslar.length < 8) {
    // Ödül dalgasında potada hazır 2 altın/kor tohumu kaynar
    oyun.taslar.push(
      yeniTasNesnesi(oyun, 'demir', 1, -0.11, 0.74),
      yeniTasNesnesi(oyun, 'katalizor', 1, 0.11, 0.74)
    );
  }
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
    potaMerkezY: 0.56,
    potaYaricap: 0.43,
    agizY: 0.17,
    nisanX: 0,
    dalga: 1,
    oz: 0,
    oncekiHedef: 0,
    hedefOz: 190,
    eksikOz: 0,
    durum: 'oyun',
    sonTasId: 0,
    kullanilanAtis: 0,
    kalanAtis: 7,
    sarsmaHakki: 1,
    sarsmaSarsinti: 0,
    hitStop: 0,
    aktifAtis: false,
    atisBekleme: 0,
    durgunSayac: 0,
    zincirAdimi: 0,
    zincirCarpani: 1,
    sonAtisOz: 0,
    enYuksekTekAtis,
    enYuksekDalga,
    ocakKivilcimi,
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

function ozEkle(oyun, tabanMiktar, x, y, etiket = '') {
  const harliBonus = 1 + oyun.kaliciBonuslar.filter((k) => k === 'harli_ocak').length * 0.35;
  const kipBonus = oyun.kip?.ozCarpani || 1;
  const kivilcimCarpani = 1 + kivilcimBonusuYuzde(oyun.ocakKivilcimi) / 100;
  const kazanilan = Math.max(1, Math.round(tabanMiktar * oyun.zincirCarpani * harliBonus * kipBonus * kivilcimCarpani));
  oyun.oz += kazanilan;
  oyun.sonAtisOz += kazanilan;
  if (oyun.sonAtisOz > oyun.enYuksekTekAtis) {
    oyun.enYuksekTekAtis = oyun.sonAtisOz;
  }
  const metin =
    oyun.zincirCarpani > 1.15
      ? `+${kazanilan} (×${oyun.zincirCarpani.toFixed(1).replace('.', ',')})`
      : etiket
        ? `+${kazanilan} ${etiket}`
        : `+${kazanilan}`;
  oyun.ucanMetinler.push({ x, y, vy: -0.22, omur: 1.0, metin });
  return kazanilan;
}

export function tasBirak(oyun, hedefX = oyun.nisanX) {
  if (oyun.durum !== 'oyun' || oyun.torba.length === 0 || oyun.atisBekleme > 0 || oyun.oz >= oyun.hedefOz) {
    return false;
  }
  const sinirliX = Math.max(-0.3, Math.min(0.3, Number(hedefX) || 0));
  oyun.nisanX = sinirliX;
  const siradaki = oyun.torba.shift();
  oyun.kalanAtis = oyun.torba.length;
  oyun.kullanilanAtis += 1;
  oyun.aktifAtis = true;
  oyun.atisBekleme = 0.26;
  oyun.durgunSayac = 0;
  oyun.zincirAdimi = 0;
  oyun.zincirCarpani = 1;
  oyun.sonAtisOz = 0;

  for (const m of oyun.muhurler) {
    if (m.kod === 'prizma_civisi') m.atisBolu = false;
  }

  const tas = yeniTasNesnesi(oyun, siradaki.tur, siradaki.seviye, sinirliX, oyun.agizY, 0, 0.08);
  oyun.taslar.push(tas);
  oyun.olaylar.push({ tur: 'birak', x: tas.x, y: tas.y, tasTur: tas.tur });
  return true;
}

export function potayiSars(oyun) {
  if (oyun.durum !== 'oyun' || oyun.sarsmaHakki <= 0 || oyun.taslar.length === 0) return false;
  oyun.sarsmaHakki -= 1;
  oyun.sarsmaSarsinti = 1.0;
  oyun.aktifAtis = true;
  oyun.durgunSayac = 0;
  oyun.zincirCarpani = Math.max(oyun.zincirCarpani, 1.25);

  const rastgele = prngOlustur(oyun.tohum + oyun.kullanilanAtis * 131 + oyun.taslar.length);
  for (const tas of oyun.taslar) {
    tas.vy = -0.62 - rastgele() * 0.22;
    tas.vx += (rastgele() - 0.5) * 0.56 - tas.x * 0.35;
    tas.olcek = 1.24;
    if (tas.tur === 'miknatis') tas.manyetikSure = 1.8;
  }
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
  if (tas.dokundu.has(muhur.id)) return;
  tas.dokundu.add(muhur.id);
  muhur.vurgu = 1.0;
  oyun.zincirAdimi += 1;

  const demirKati = tas.tur === 'demir' ? 2 : 1;

  if (muhur.kod === 'bakir_can') {
    oyun.zincirCarpani += 0.35 * demirKati;
    ozEkle(oyun, 16 * demirKati, muhur.xNorm, muhur.yNorm, 'Çan');
  } else if (muhur.kod === 'prizma_civisi') {
    oyun.zincirCarpani += 0.25;
    ozEkle(oyun, 12, muhur.xNorm, muhur.yNorm, 'Prizma');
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
    ozEkle(oyun, 14, muhur.xNorm, muhur.yNorm, 'Körük');
  } else if (muhur.kod === 'cekim_pimi') {
    oyun.zincirCarpani += 0.25;
    ozEkle(oyun, 12, muhur.xNorm, muhur.yNorm, 'Çekim');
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
    ozEkle(oyun, 20, muhur.xNorm, muhur.yNorm, 'Altın');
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
  oyun.olaylar.push({ tur: 'muhur', adim: oyun.zincirAdimi, x: muhur.xNorm, y: muhur.yNorm });
}

function secenekleriUret(oyun) {
  const rastgele = prngOlustur(oyun.tohum + oyun.dalga * 4099);
  const havuz = [];

  if (oyun.muhurler.length < MUHUR_YUVASI.length) {
    for (const kod of ['prizma_civisi', 'koruk_halkasi', 'cekim_pimi', 'altin_cember', 'bakir_can']) {
      const s = MUHUR_SABLONLARI[kod];
      havuz.push({
        tip: 'muhur',
        kod,
        etiket: 'Duvar Mührü',
        ad: s.ad,
        aciklama: s.aciklama
      });
    }
  }

  havuz.push(
    {
      tip: 'torba',
      kod: 'katalizor_asisi',
      etiket: 'Torba Evrimi',
      ad: 'Katalizör Aşısı',
      aciklama: 'Torbaya 2 adet joker Katalizör (★) taşı ekler.'
    },
    {
      tip: 'torba',
      kod: 'kor_harmani',
      etiket: 'Torba Evrimi',
      ad: 'Kor Harmanı',
      aciklama: 'Torbaya 2 adet seviye 2 Kor (▲) taşı ekler.'
    },
    {
      tip: 'torba',
      kod: 'civa_damlasi',
      etiket: 'Torba Evrimi',
      ad: 'Cıva Damlası',
      aciklama: 'Torbaya 2 adet kopyalayıcı Cıva (●) taşı ekler.'
    },
    {
      tip: 'kural',
      kod: 'harli_ocak',
      etiket: 'Kazan Ustası',
      ad: 'Harlı Ocak',
      aciklama: 'Tüm birleşme ve mühür özlerini kalıcı +%35 artırır.'
    },
    {
      tip: 'kural',
      kod: 'derin_kepce',
      etiket: 'Kazan Ustası',
      ad: 'Derin Kepçe',
      aciklama: 'Her dalgada torbadan +1 ek taş atış hakkı verir.'
    }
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

  // Potada çok fazla küçük taş biriktiyse en yüksek 5 taşı koruyup potayı ferahlat
  if (oyun.taslar.length > 6) {
    oyun.taslar.sort((a, b) => b.seviye - a.seviye);
    oyun.taslar.length = 6;
  }

  dalgaHazirla(oyun);
  return true;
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
  const surtunme = oyun.kip?.surtunme || 0.992;

  for (let adim = 0; adim < altAdim; adim++) {
    const silinecek = new Set();
    const eklenecek = [];

    for (const tas of oyun.taslar) {
      if (!tas.dokundu) tas.dokundu = new Set();
      tas.r = tas.r || yaricapHesapla(tas.seviye);
      tas.vy += yercekimi * h;
      tas.vx *= Math.pow(surtunme, 1);
      tas.vy *= Math.pow(surtunme, 1);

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
      if (tas.y < oyun.potaMerkezY - 0.16) {
        const agizSinir = 0.34 - tas.r;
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
          tas.vx -= (1 + elBilgi.esneklik) * normalHiz * nx;
          tas.vy -= (1 + elBilgi.esneklik) * normalHiz * ny;
          // Teğet sürtünme ile kazanın tabanına tatlı yuvarlanma
          const tx = -ny;
          const ty = nx;
          const tegetHiz = tas.vx * tx + tas.vy * ty;
          tas.vx -= tegetHiz * 0.04 * tx;
          tas.vy -= tegetHiz * 0.04 * ty;
        }
      }

      // Üst tavan taşma koruması
      if (tas.y < 0.12 + tas.r) {
        tas.y = 0.12 + tas.r;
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
            tas.vx -= 1.75 * vn * nx;
            tas.vy -= 1.75 * vn * ny;
            // Tam dikey kilitlenmeyi önleyen hafif simya sapması
            if (Math.abs(nx) < 0.08) tas.vx += (tas.id % 2 === 0 ? 1 : -1) * 0.16;
          }
          tas.olcek = 1.25;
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
            oyun.zincirCarpani += katalizorVar ? 0.65 : 0.35;
            const komsuCarpan = komsuKatalizorCarpani(oyun, mx, my, a.id, b.id);
            const taban = SEVIYE_TABAN_OZ[yeniSeviye] * (katalizorVar ? 1.65 : 1) * komsuCarpan;
            ozEkle(oyun, taban, mx, my, ELEMENTLER[yeniTur].sembol);

            const renkToken = ELEMENTLER[yeniTur].renkToken;
            oyun.halkalar.push({ x: mx, y: my, r: birlesmis.r * 0.6, maksR: birlesmis.r * 2.5, omur: 1, renkToken });
            oyun.olaylar.push({ tur: 'birlesme', seviye: yeniSeviye, adim: oyun.zincirAdimi, x: mx, y: my });

            if (yeniSeviye >= 3 || oyun.zincirAdimi >= 3) {
              oyun.hitStop = 0.024;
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

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const normalHiz = rvx * nx + rvy * ny;
          if (normalHiz < 0) {
            const esneklik = Math.min(
              (ELEMENTLER[a.tur] || ELEMENTLER.kor).esneklik,
              (ELEMENTLER[b.tur] || ELEMENTLER.kor).esneklik
            );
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

  // Hareket durgunlaştı mı kontrolü
  const enYuksekHiz = oyun.taslar.reduce((maks, t) => Math.max(maks, Math.hypot(t.vx, t.vy)), 0);
  if (oyun.aktifAtis) {
    if (enYuksekHiz < 0.075) {
      oyun.durgunSayac += guvenliDt;
      if (oyun.durgunSayac >= 0.22) {
        oyun.aktifAtis = false;
        oyun.durgunSayac = 0;
        oyun.sonTamamlananAtisOz = oyun.sonAtisOz;
        oyun.zincirCarpani = 1;
        oyun.zincirAdimi = 0;
      }
    } else {
      oyun.durgunSayac = 0;
    }
  }

  // Dalga geçişi veya şeffaf kayıp analizi (sarsma hakkı duruyorsa oyuncuya son kurtarma şansı tanınır)
  if (!oyun.aktifAtis) {
    if (oyun.oz >= oyun.hedefOz) {
      oyun.durum = 'secim';
      oyun.secenekler = secenekleriUret(oyun);
      oyun.yakinCift = null;
      oyun.olaylar.push({ tur: 'dalga_tamam', dalga: oyun.dalga });
    } else if (oyun.kalanAtis <= 0 && (oyun.sarsmaHakki <= 0 || oyun.taslar.length === 0)) {
      oyun.durum = 'kayip';
      oyun.eksikOz = Math.max(1, Math.round(oyun.hedefOz - oyun.oz));
      const kazanilanKivilcim = Math.max(6, Math.round(oyun.oz * 0.06 + oyun.dalga * 5));
      oyun.ocakKivilcimi = (oyun.ocakKivilcimi || 0) + kazanilanKivilcim;
      oyun.sonKivilcim = kazanilanKivilcim;
      oyun.yakinCift = enYakinCiftiBul(oyun);
      oyun.olaylar.push({ tur: 'kayip', eksikOz: oyun.eksikOz });
    }
  }
}
