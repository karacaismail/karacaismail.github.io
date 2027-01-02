// Pota yerel kayıt katmanı (saf modül). Yalnız cihazda saklanır, sunucu yoktur.
// Anahtar korunur: pota.durum.v1. Şema sürümü kaydın içindeki "surum" alanındadır.
// Sürüm 1 (alan yok): koşu ve ilerleme aynı düz nesnedeydi.
// Sürüm 2: eski alan adları aynen durur. Ek olarak "surum" ve koşudan bağımsız "ilerleme" nesnesi vardır.
import {
  ELEMENTLER,
  MUHUR_SABLONLARI,
  dalgaBilgisi,
  hedefOzHesapla,
  yaricapHesapla,
  muhurYuvayaOturt,
  muhurYuvalari,
  kosuOzetiUret
} from './simya.js';

export const KAYIT_ANAHTARI = 'pota.durum.v1';
export const SEMA_SURUMU = 2;

const DURUMLAR = ['oyun', 'secim', 'kayip'];
const KURAL_KODLARI = ['harli_ocak', 'derin_kepce'];
const TORBA_KODLARI = ['katalizor_asisi', 'kor_harmani', 'civa_damlasi'];

function duzNesneMi(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function sayi(v, varsayilan, enAz = -Infinity, enCok = Infinity) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return varsayilan;
  return Math.min(enCok, Math.max(enAz, v));
}

function tamSayi(v, varsayilan, enAz = 0, enCok = Number.MAX_SAFE_INTEGER) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return varsayilan;
  return Math.min(enCok, Math.max(enAz, Math.round(v)));
}

export function bosIlerleme() {
  return {
    enYuksekDalga: 1,
    enYuksekTekAtis: 0,
    ocakKivilcimi: 0,
    yildizlar: {},
    enCokYildiz: 0,
    ipucuGoruldu: false,
    kosuSayisi: 0
  };
}

function tasTanimiGecerliMi(t) {
  return duzNesneMi(t) && Object.hasOwn(ELEMENTLER, t.tur) && Number.isInteger(t.seviye) && t.seviye >= 1 && t.seviye <= 6;
}

function ilerlemeCoz(veri, eskiSurum) {
  const ilerleme = bosIlerleme();
  const kaynak = duzNesneMi(veri.ilerleme) ? veri.ilerleme : veri;
  ilerleme.enYuksekDalga = tamSayi(kaynak.enYuksekDalga, 1, 1, 9999);
  ilerleme.enYuksekTekAtis = tamSayi(kaynak.enYuksekTekAtis, 0, 0);
  ilerleme.ocakKivilcimi = tamSayi(kaynak.ocakKivilcimi, 0, 0);
  if (duzNesneMi(kaynak.yildizlar)) {
    for (const [dalga, yildiz] of Object.entries(kaynak.yildizlar)) {
      const d = Number(dalga);
      if (Number.isInteger(d) && d >= 1 && d <= 9999 && Number.isInteger(yildiz) && yildiz >= 1 && yildiz <= 3) {
        ilerleme.yildizlar[d] = yildiz;
      }
    }
  }
  ilerleme.enCokYildiz = tamSayi(kaynak.enCokYildiz, 0, 0);
  ilerleme.kosuSayisi = tamSayi(kaynak.kosuSayisi, 0, 0);
  if (eskiSurum) {
    // Göç: daha önce oynamış kişiye öğretici zorla gösterilmez.
    ilerleme.ipucuGoruldu =
      tamSayi(veri.kullanilanAtis, 0, 0) > 0 ||
      tamSayi(veri.dalga, 1, 1) > 1 ||
      ilerleme.enYuksekDalga > 1 ||
      ilerleme.ocakKivilcimi > 0 ||
      ilerleme.enYuksekTekAtis > 0;
  } else {
    ilerleme.ipucuGoruldu = kaynak.ipucuGoruldu === true;
  }
  return ilerleme;
}

function kosuCoz(veri) {
  if (!Array.isArray(veri.taslar) || !Array.isArray(veri.torba)) return null;

  const taslar = [];
  const gorulenId = new Set();
  for (const t of veri.taslar) {
    if (!tasTanimiGecerliMi(t)) continue;
    if (typeof t.x !== 'number' || typeof t.y !== 'number' || !Number.isFinite(t.x) || !Number.isFinite(t.y)) continue;
    const id = tamSayi(t.id, -1, 0);
    if (id < 0 || gorulenId.has(id)) continue;
    gorulenId.add(id);
    taslar.push({
      id,
      tur: t.tur,
      seviye: t.seviye,
      x: sayi(t.x, 0, -0.45, 0.45),
      y: sayi(t.y, 0.8, 0.1, 1.0),
      vx: sayi(t.vx, 0, -3, 3),
      vy: sayi(t.vy, 0, -3, 3),
      kopyalandi: t.kopyalandi === true,
      dokundu: Array.isArray(t.dokundu) ? t.dokundu.filter((d) => typeof d === 'string').slice(0, 8) : []
    });
  }

  const torba = veri.torba.filter(tasTanimiGecerliMi).map((t) => ({ tur: t.tur, seviye: t.seviye }));
  const tamTorbaHam = Array.isArray(veri.tamTorba) ? veri.tamTorba.filter(tasTanimiGecerliMi) : [];
  const tamTorba = tamTorbaHam.length > 0 ? tamTorbaHam.map((t) => ({ tur: t.tur, seviye: t.seviye })) : null;

  const yuvaSayisi = muhurYuvalari().length;
  const muhurHam = Array.isArray(veri.muhurler) ? veri.muhurler : [];
  const muhurler = muhurHam
    .filter((m) => duzNesneMi(m) && Object.hasOwn(MUHUR_SABLONLARI, m.kod))
    .slice(0, yuvaSayisi)
    .map((m) => ({ kod: m.kod, dalgaSayaci: tamSayi(m.dalgaSayaci, 0, 0, 99) }));

  const kaliciBonuslar = Array.isArray(veri.kaliciBonuslar)
    ? veri.kaliciBonuslar.filter((k) => KURAL_KODLARI.includes(k)).slice(0, 200)
    : [];

  const secenekler = Array.isArray(veri.secenekler)
    ? veri.secenekler
        .filter(
          (s) =>
            duzNesneMi(s) &&
            ((s.tip === 'muhur' && Object.hasOwn(MUHUR_SABLONLARI, s.kod)) ||
              (s.tip === 'torba' && TORBA_KODLARI.includes(s.kod)) ||
              (s.tip === 'kural' && KURAL_KODLARI.includes(s.kod)))
        )
        .slice(0, 3)
        .map((s) => ({ tip: s.tip, kod: s.kod, ad: typeof s.ad === 'string' ? s.ad : s.kod }))
    : [];

  let durum = DURUMLAR.includes(veri.durum) ? veri.durum : 'oyun';
  // Seçenekleri bozulmuş seçim durumu oyuna döner. Motor hedef dolu olduğu için seçimi yeniden üretir.
  if (durum === 'secim' && secenekler.length === 0) durum = 'oyun';

  const dalgaYildizlari = {};
  if (duzNesneMi(veri.dalgaYildizlari)) {
    for (const [dalga, yildiz] of Object.entries(veri.dalgaYildizlari)) {
      const d = Number(dalga);
      if (Number.isInteger(d) && d >= 1 && Number.isInteger(yildiz) && yildiz >= 1 && yildiz <= 3) dalgaYildizlari[d] = yildiz;
    }
  }

  const sonYildiz =
    duzNesneMi(veri.sonYildiz) && Number.isInteger(veri.sonYildiz.yildiz) && duzNesneMi(veri.sonYildiz.kosullar)
      ? {
          dalga: tamSayi(veri.sonYildiz.dalga, 1, 1),
          yildiz: Math.min(3, Math.max(1, veri.sonYildiz.yildiz)),
          kosullar: {
            gecti: true,
            atisArtirdi: veri.sonYildiz.kosullar.atisArtirdi === true,
            zincirKurdu: veri.sonYildiz.kosullar.zincirKurdu === true
          },
          kalanAtis: tamSayi(veri.sonYildiz.kalanAtis, 0, 0),
          enUzunZincir: tamSayi(veri.sonYildiz.enUzunZincir, 0, 0)
        }
      : null;

  return {
    tohum: tamSayi(veri.tohum, 20270101, 1),
    dalga: tamSayi(veri.dalga, 1, 1, 9999),
    oz: tamSayi(veri.oz, 0, 0),
    oncekiHedef: tamSayi(veri.oncekiHedef, 0, 0),
    hedefOz: tamSayi(veri.hedefOz, 0, 0),
    eksikOz: tamSayi(veri.eksikOz, 0, 0),
    durum,
    sonTasId: tamSayi(veri.sonTasId, 0, 0),
    kullanilanAtis: tamSayi(veri.kullanilanAtis, 0, 0),
    dalgaAtislari: Array.isArray(veri.dalgaAtislari) ? veri.dalgaAtislari.slice(-100).filter(duzNesneMi).map(a => ({
      x: a.x === null ? null : tamSayi(a.x, 50, 0, 100), oz: tamSayi(a.oz, 0, 0), zincir: tamSayi(a.zincir, 0, 0)
    })) : [],
    sarsmaHakki: tamSayi(veri.sarsmaHakki, 1, 0, 9),
    sonKivilcim: tamSayi(veri.sonKivilcim, 0, 0),
    tamTorba,
    torba,
    taslar,
    muhurler: muhurler.length > 0 ? muhurler : null,
    kaliciBonuslar,
    secenekler,
    // Sürüm 2 ile gelen koşu alanları (eski kayıtta yoktur)
    kosuEnIyiAtis: tamSayi(veri.kosuEnIyiAtis, 0, 0),
    kosuYildiz: tamSayi(veri.kosuYildiz, 0, 0),
    kosuBasiRekorDalga: tamSayi(veri.kosuBasiRekorDalga, 0, 0),
    kosuBasiRekorAtis: tamSayi(veri.kosuBasiRekorAtis, -1, -1),
    dalgaEnUzunZincir: tamSayi(veri.dalgaEnUzunZincir, 0, 0),
    dalgaYildizlari,
    sonYildiz
  };
}

// Ham kayıt metnini çözer. Hiçbir girdi hata fırlatmaz. Geçerli alanlar korunur, bozuk alanlar atılır.
export function kayitCoz(hamMetin) {
  let veri = null;
  try {
    veri = typeof hamMetin === 'string' && hamMetin.length > 0 ? JSON.parse(hamMetin) : null;
  } catch {
    veri = null;
  }
  if (!duzNesneMi(veri)) {
    return { kosu: null, ilerleme: bosIlerleme(), ayar: { ses: true, titresim: true }, gocEdildi: false };
  }
  const surum = tamSayi(veri.surum, 1, 1);
  const eskiSurum = surum < SEMA_SURUMU;
  let kosu = null;
  let ilerleme = bosIlerleme();
  try {
    ilerleme = ilerlemeCoz(veri, eskiSurum);
    kosu = kosuCoz(veri);
  } catch {
    kosu = null;
  }
  return {
    kosu,
    ilerleme,
    ayar: {
      ses: typeof veri.ses === 'boolean' ? veri.ses : true,
      titresim: typeof veri.titresim === 'boolean' ? veri.titresim : true
    },
    gocEdildi: eskiSurum
  };
}

// Çözülmüş koşuyu oyuna yerleştirir. Mühürler güncel yuva konumuna oturtulur (eski konum tıkanma üretirdi).
export function oyunaUygula(oyun, kosu, ilerleme) {
  if (ilerleme) {
    oyun.enYuksekDalga = Math.max(1, ilerleme.enYuksekDalga || 1);
    oyun.enYuksekTekAtis = ilerleme.enYuksekTekAtis || 0;
    oyun.ocakKivilcimi = ilerleme.ocakKivilcimi || 0;
    oyun.kosuBasiRekorDalga = oyun.enYuksekDalga;
    oyun.kosuBasiRekorAtis = oyun.enYuksekTekAtis;
  }
  if (!kosu) return oyun;

  const maksTasId = kosu.taslar.reduce((maks, t) => Math.max(maks, t.id), 0);
  oyun.tohum = kosu.tohum;
  oyun.dalga = kosu.dalga;
  oyun.kip = dalgaBilgisi(kosu.dalga);
  oyun.oz = kosu.oz;
  oyun.oncekiHedef = kosu.oncekiHedef;
  oyun.hedefOz = kosu.hedefOz > 0 ? kosu.hedefOz : kosu.oncekiHedef + hedefOzHesapla(kosu.dalga);
  oyun.eksikOz = kosu.eksikOz;
  oyun.durum = kosu.durum;
  oyun.sonTasId = Math.max(kosu.sonTasId, maksTasId);
  oyun.kullanilanAtis = kosu.kullanilanAtis;
  oyun.dalgaAtislari = kosu.dalgaAtislari || [];
  oyun.sarsmaHakki = kosu.sarsmaHakki;
  oyun.sonKivilcim = kosu.sonKivilcim;
  if (kosu.tamTorba) oyun.tamTorba = kosu.tamTorba.map((t) => ({ ...t }));
  oyun.torba = kosu.torba.map((t) => ({ ...t }));
  oyun.kalanAtis = oyun.torba.length;
  oyun.taslar = kosu.taslar.map((t) => ({
    id: t.id,
    tur: t.tur,
    seviye: t.seviye,
    x: t.x,
    y: t.y,
    vx: t.vx,
    vy: t.vy,
    r: yaricapHesapla(t.seviye),
    kopyalandi: t.kopyalandi,
    olcek: 1,
    olcekHiz: 0,
    manyetikSure: 0,
    dokundu: new Set(t.dokundu)
  }));
  if (kosu.muhurler) {
    oyun.muhurler = kosu.muhurler.map((m, i) => muhurYuvayaOturt(m.kod, i, m.dalgaSayaci)).filter(Boolean);
  }
  oyun.kaliciBonuslar = [...kosu.kaliciBonuslar];
  oyun.secenekler = kosu.secenekler.map((s) => ({ ...s }));
  oyun.aktifAtis = false;
  oyun.atisBekleme = 0;

  oyun.kosuEnIyiAtis = kosu.kosuEnIyiAtis;
  oyun.kosuYildiz = kosu.kosuYildiz;
  oyun.dalgaEnUzunZincir = kosu.dalgaEnUzunZincir;
  oyun.dalgaYildizlari = { ...kosu.dalgaYildizlari };
  oyun.sonYildiz = kosu.sonYildiz;
  if (kosu.kosuBasiRekorDalga > 0) oyun.kosuBasiRekorDalga = kosu.kosuBasiRekorDalga;
  if (kosu.kosuBasiRekorAtis >= 0) oyun.kosuBasiRekorAtis = kosu.kosuBasiRekorAtis;
  if (oyun.durum === 'kayip') oyun.ozet = kosuOzetiUret(oyun);
  return oyun;
}

// Kalıcı ilerlemeyi oyunun güncel değerleriyle birleştirir. Değerler hiçbir zaman küçülmez (kıvılcım hariç, o oyundan okunur).
export function ilerlemeGuncelle(ilerleme, oyun) {
  ilerleme.enYuksekDalga = Math.max(ilerleme.enYuksekDalga || 1, oyun.enYuksekDalga || 1, oyun.dalga || 1);
  ilerleme.enYuksekTekAtis = Math.max(ilerleme.enYuksekTekAtis || 0, oyun.enYuksekTekAtis || 0);
  ilerleme.ocakKivilcimi = Math.max(0, Math.round(oyun.ocakKivilcimi || 0));
  ilerleme.enCokYildiz = Math.max(ilerleme.enCokYildiz || 0, oyun.kosuYildiz || 0);
  for (const [dalga, yildiz] of Object.entries(oyun.dalgaYildizlari || {})) {
    ilerleme.yildizlar[dalga] = Math.max(ilerleme.yildizlar[dalga] || 0, yildiz);
  }
  return ilerleme;
}

// Depoya yazılacak nesne. Sürüm 1 alan adları aynen korunur, yeni alanlar yalnız eklenir.
export function kayitVerisiUret(oyun, ayar, ilerleme) {
  const guncelIlerleme = ilerlemeGuncelle({ ...bosIlerleme(), ...ilerleme, yildizlar: { ...(ilerleme?.yildizlar || {}) } }, oyun);
  return {
    surum: SEMA_SURUMU,
    tohum: oyun.tohum,
    dalga: oyun.dalga,
    oz: oyun.oz,
    oncekiHedef: oyun.oncekiHedef,
    hedefOz: oyun.hedefOz,
    eksikOz: oyun.eksikOz,
    durum: oyun.durum,
    sonTasId: oyun.sonTasId,
    kullanilanAtis: oyun.kullanilanAtis,
    // Devam kaydı atışı durgun açar. Atış sırasında kapanırsa o ana kadarki kazanımı da koru.
    dalgaAtislari: oyun.aktifAtis
      ? [...oyun.dalgaAtislari, { x: oyun.atisKonumu, oz: oyun.sonAtisOz, zincir: oyun.zincirAdimi }]
      : oyun.dalgaAtislari,
    kalanAtis: oyun.kalanAtis,
    sarsmaHakki: oyun.sarsmaHakki,
    enYuksekTekAtis: guncelIlerleme.enYuksekTekAtis,
    enYuksekDalga: guncelIlerleme.enYuksekDalga,
    ocakKivilcimi: guncelIlerleme.ocakKivilcimi,
    sonKivilcim: oyun.sonKivilcim || 0,
    tamTorba: oyun.tamTorba,
    torba: oyun.torba,
    taslar: oyun.taslar.map((t) => ({
      id: t.id,
      tur: t.tur,
      seviye: t.seviye,
      x: t.x,
      y: t.y,
      vx: t.vx,
      vy: t.vy,
      r: t.r,
      kopyalandi: !!t.kopyalandi,
      dokundu: [...(t.dokundu || [])]
    })),
    muhurler: oyun.muhurler.map((m) => ({
      id: m.id,
      kod: m.kod,
      ad: m.ad,
      sembol: m.sembol,
      renkToken: m.renkToken,
      xNorm: m.xNorm,
      yNorm: m.yNorm,
      r: m.r,
      vurgu: 0,
      dalgaSayaci: m.dalgaSayaci || 0
    })),
    kaliciBonuslar: oyun.kaliciBonuslar,
    secenekler: oyun.secenekler,
    ses: ayar?.ses !== false,
    titresim: ayar?.titresim !== false,
    kosuEnIyiAtis: oyun.kosuEnIyiAtis || 0,
    kosuYildiz: oyun.kosuYildiz || 0,
    kosuBasiRekorDalga: oyun.kosuBasiRekorDalga || 1,
    kosuBasiRekorAtis: oyun.kosuBasiRekorAtis || 0,
    dalgaEnUzunZincir: oyun.dalgaEnUzunZincir || 0,
    dalgaYildizlari: oyun.dalgaYildizlari || {},
    sonYildiz: oyun.sonYildiz || null,
    ilerleme: guncelIlerleme
  };
}

// Depodan okur. Depo yoksa ya da erişim engelliyse boş kayıt döner.
export function depoOku(depo) {
  let ham = null;
  try {
    ham = depo ? depo.getItem(KAYIT_ANAHTARI) : null;
  } catch {
    ham = null;
  }
  return kayitCoz(ham);
}

// Depoya yazar. Kota ya da erişim hatası oyunu durdurmaz, yalnız false döner.
export function depoYaz(depo, veri) {
  try {
    if (!depo) return false;
    depo.setItem(KAYIT_ANAHTARI, JSON.stringify(veri));
    return true;
  } catch {
    return false;
  }
}
