// Bir Çorap Daha: kural ve simülasyon.
// Bu modül saftır. Çizimi, sesi, DOM'u ve saati bilmez. Rastgelelik yalnız tohumlu üreteçten gelir.
// Durum düz veridir. JSON'a yazılabilir ve kopyalanabilir.

export const ADIM = 1 / 120;
export const SACILMA_ADIM = 144; // 1,2 saniye

// Kural sürümü: denge sayılarının adı. Sayılar değişirse yeni sürüm eklenir, eskisi silinmez.
// Eski sürümle başlamış tur kendi sayılarıyla sürer. Kayıt bu yüzden bozulmaz.
export const KURAL_SURUMU = 2;

const SURUMLER = Object.freeze({
  // 0.1.0 sürümünün sayıları. Eski kayıtlar (s:1) bu sayılarla açılır. Değiştirmeyin.
  1: Object.freeze({
    dayanim: 0.54,
    catlamaEsigi: 0.8,
    yercekimi: 620,
    tekrar: 8,
    ezEnCok: 0.5,
    yukReferans: 1200,
    ezHizi: 0.08,
    tasmaKatsayisi: 2,
    kapakPayi: 0,
    catlamaYuku: 900,
    ustRisk: 0.3,
    kaymaIvmesi: 600,
    surtunme: 0.2,
    temasPayi: 1.5,
    enCokDusmeAdimi: 1200,
    durulmaAraligi: 12,
    durulmaKayma: 0.04,
    durulmaEz: 0.004,
    gecAdim: 1200,
    gecKayma: 0,
    izgara: 0.5,
    hizliEleme: false,
    kesinKok: false,
    tasincaDurur: false
  }),
  // Ölçümle ayarlanan sayılar. Gerekçesi OLCUM.md içindedir.
  2: Object.freeze({
    dayanim: 1.08,
    catlamaEsigi: 0.8,
    yercekimi: 1000,
    tekrar: 8,
    ezEnCok: 0.5,
    yukReferans: 1200,
    ezHizi: 0.16,
    tasmaKatsayisi: 12,
    kapakPayi: 12,
    catlamaYuku: 600,
    ustRisk: 0.3,
    kaymaIvmesi: 1800,
    surtunme: 0.25,
    temasPayi: 1.5,
    enCokDusmeAdimi: 300,
    durulmaAraligi: 6,
    durulmaKayma: 0.12,
    durulmaEz: 0.01,
    gecAdim: 120, // bu adımdan sonra yavaş sürünen eşya beklenmez
    gecKayma: 1,
    izgara: 2,
    hizliEleme: true,
    kesinKok: true, // uzaklık karekökle hesaplanır. Sonuç her tarayıcıda bit bit aynıdır.
    tasincaDurur: true
  })
});

export const surumBilinir = (kv) => Object.prototype.hasOwnProperty.call(SURUMLER, kv);
export const kuralSayilari = (kv = KURAL_SURUMU) => SURUMLER[kv] || null;
const P = (durum) => SURUMLER[durum.kv] || SURUMLER[KURAL_SURUMU];

export const BAVUL = Object.freeze({
  genislik: 100,
  derinlik: 56, // kapak çizgisi y = 0, taban y = derinlik
  dayanim: SURUMLER[KURAL_SURUMU].dayanim,
  catlamaEsigi: SURUMLER[KURAL_SURUMU].catlamaEsigi, // dayanımın bu oranında kırılgan eşya çatlar
  birakmaY: -40,
  dolulukSiniri: -24
});

export const EN_COK_DUSME_ADIMI = SURUMLER[KURAL_SURUMU].enCokDusmeAdimi;
const TESELLI_ORANI = 0.1;
const SIRA_UZUNLUGU = 12;
const BOT_SEYREKLIK = 2; // bot her ikinci konumu dener
const SACILMA_CEKIMI = 620; // patlama sahnesinin yerçekimi. Görseldir, sürümle değişmez.

function esya(ad, sekil, en, boy, sertlik, puan, kirilgan = false, catlakPuan = 0) {
  const alan = sekil === 'daire' ? Math.PI * (en / 2) * (en / 2) : en * boy;
  return Object.freeze({
    ad,
    sekil,
    en,
    boy,
    sertlik,
    puan,
    kirilgan,
    catlakPuan,
    alan,
    kutle: alan * (0.5 + sertlik),
    agirlik: 0.3 + 0.7 * sertlik // basınca katkı. Yumuşak eşya az, sert eşya çok basar.
  });
}

export const ESYALAR = Object.freeze({
  corap: esya('Çorap', 'kutu', 22, 12, 0.1, 2),
  kazak: esya('Kazak', 'kutu', 44, 20, 0.05, 6),
  havlu: esya('Havlu', 'kutu', 40, 14, 0.08, 4),
  ordek: esya('Plastik ördek', 'daire', 22, 22, 0.45, 4),
  ayakkabi: esya('Ayakkabı', 'kutu', 36, 18, 0.6, 7),
  sampuan: esya('Şampuan', 'kutu', 14, 32, 0.75, 5),
  gozluk: esya('Gözlük', 'kutu', 28, 10, 0.8, 7, true, 2),
  kupa: esya('Kupa', 'daire', 24, 24, 0.9, 8, true, 3),
  kitap: esya('Kitap', 'kutu', 36, 12, 0.95, 5),
  utu: esya('Ütü', 'kutu', 34, 26, 1, 9)
});

const TUR_LISTESI = Object.keys(ESYALAR);
const BAVUL_ALANI = BAVUL.genislik * BAVUL.derinlik;

// ---------------------------------------------------------------- tohum

export function tohumSayisi(metin) {
  let h = 2166136261;
  const s = String(metin);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function uretec(tohum) {
  let a = tohum >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Parametre yokken kullanılan sabit tohum dizisi. Tarihe bağlı değildir.
export function varsayilanTohum(turNo) {
  return `gri-${Math.max(1, Math.floor(turNo) || 1)}`;
}

export function siraUret(tohumMetni) {
  const r = uretec(tohumSayisi(tohumMetni));
  const torba = [...TUR_LISTESI, 'corap', 'corap'];
  for (let i = torba.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [torba[i], torba[j]] = [torba[j], torba[i]];
  }
  return torba.slice(0, SIRA_UZUNLUGU);
}

// ---------------------------------------------------------------- durum

export function yeniTur(tohumMetni, secenek = {}) {
  const tohum = String(tohumMetni);
  return {
    kv: surumBilinir(secenek.kv) ? secenek.kv : KURAL_SURUMU,
    tohum,
    sira: secenek.sira ? [...secenek.sira] : siraUret(tohum),
    sayac: 0,
    govdeler: [],
    hamleler: [],
    evre: 'nisan', // nisan | dusuyor | kapandi | patladi
    dusmeAdimi: 0,
    iz: [],
    basinc: 0,
    hacimBasinci: 0,
    tasiran: null,
    sacilmaAdimi: 0,
    fermuar: false,
    sonuc: null,
    kapaliGorunum: null,
    gecmis: [], // her oturan eşyadan sonra: fermuar o an çekilseydi alınacak puan
    olaylar: []
  };
}

export function kopyala(durum) {
  return JSON.parse(JSON.stringify(durum));
}

export function yariOlcu(g) {
  const t = ESYALAR[g.tur];
  if (t.sekil === 'daire') {
    const r = (t.en / 2) * (1 - g.ez * 0.5);
    return { hw: r, hh: r };
  }
  return { hw: t.en / 2, hh: (t.boy / 2) * (1 - g.ez) };
}

export function ezilmeHedefi(sertlik, yuk, p = SURUMLER[KURAL_SURUMU]) {
  return (1 - sertlik) * p.ezEnCok * Math.min(1, Math.max(0, yuk) / p.yukReferans);
}

// Gerilim oranı: 1 patlama sınırıdır.
export function gerilim(durum) {
  return durum.basinc / P(durum).dayanim;
}

// Kırılgan eşyanın çatlamaya başladığı gerilim oranı.
export function catlamaEsigi(durum) {
  return P(durum).catlamaEsigi;
}

// Taşma çizgisinin yeri: kapak çizgisinin bu kadar altı. Çizgiyi aşan eşya gerilimi artırır.
export function tasmaCizgisi(durum) {
  return P(durum).kapakPayi;
}

// Bavul taştı mı? Taşan turda karar kalmaz, fermuar zorlanır.
export function tastiMi(durum) {
  return durum.basinc > P(durum).dayanim;
}

export function doluMu(durum) {
  // Düşmekte olan son eşya sayılmaz. Yalnız yerleşmiş yığına bakılır.
  const sayi = durum.evre === 'dusuyor' ? durum.govdeler.length - 1 : durum.govdeler.length;
  for (let i = 0; i < sayi; i++) {
    const g = durum.govdeler[i];
    if (g.y - yariOlcu(g).hh < BAVUL.dolulukSiniri) return true;
  }
  return false;
}

export function siradaki(durum, kac = 0) {
  const tur = durum.sira[durum.sayac + kac];
  return tur ? { tur, ...ESYALAR[tur] } : null;
}

// Nişanın oturduğu ızgara aralığı, dünya birimi.
export function izgara(durum) {
  return P(durum).izgara;
}

export function nisanSinirla(durum, x) {
  const s = siradaki(durum);
  const hw = s ? s.en / 2 : 0;
  const sinirli = Math.max(hw, Math.min(BAVUL.genislik - hw, Number(x) || 0));
  const iz = P(durum).izgara;
  if (iz === 0.5) return Math.round(sinirli * 2) / 2;
  return Math.min(BAVUL.genislik - hw, hw + Math.round((sinirli - hw) / iz) * iz);
}

// Sıradaki eşyanın bırakılabileceği bütün konumlar.
export function konumlar(durum) {
  const s = siradaki(durum);
  if (!s) return [];
  const hw = s.en / 2;
  const iz = P(durum).izgara;
  const liste = [];
  for (let x = hw; x <= BAVUL.genislik - hw + 1e-9; x += iz) liste.push(nisanSinirla(durum, x));
  return liste;
}

// Sıradaki eşyanın yalnız hacminden gelen katkı. Konumdan bağımsızdır.
export function enAzArtis(durum) {
  const s = siradaki(durum);
  return s ? (s.alan * s.agirlik) / BAVUL_ALANI : 0;
}

// Yerleşmiş eşya sayısı. Düşmekte olan son eşya puana ve gerilime birlikte, oturunca katılır.
function yerlesmisSayi(durum) {
  return durum.evre === 'dusuyor' ? durum.govdeler.length - 1 : durum.govdeler.length;
}

export function toplamPuan(durum) {
  let p = 0;
  const sayi = yerlesmisSayi(durum);
  for (let i = 0; i < sayi; i++) p += ESYALAR[durum.govdeler[i].tur].puan;
  return p;
}

// Fermuar şimdi çekilirse alınacak puan. Durumu değiştirmez.
// Karar anında ekranda görünen puan budur. fermuarCek aynı hesabı kullanır.
export function kapanisTahmini(durum) {
  const toplam = toplamPuan(durum);
  if (durum.basinc > P(durum).dayanim) {
    return { patlar: true, puan: Math.max(1, Math.floor(toplam * TESELLI_ORANI)), toplam, dusus: 0 };
  }
  let puan = 0;
  const sayi = yerlesmisSayi(durum);
  for (let i = 0; i < sayi; i++) {
    const g = durum.govdeler[i];
    const t = ESYALAR[g.tur];
    puan += t.kirilgan && g.riskli ? t.catlakPuan : t.puan;
  }
  return { patlar: false, puan, toplam, dusus: toplam - puan };
}

// ---------------------------------------------------------------- hamleler

export function birak(durum, x) {
  if (durum.evre !== 'nisan') return false;
  if (durum.sayac >= durum.sira.length || doluMu(durum)) return false;
  const p = P(durum);
  if (p.tasincaDurur && durum.basinc > p.dayanim) return false; // taşan bavula eşya konmaz
  const nx = nisanSinirla(durum, x);
  durum.govdeler.push({
    id: durum.govdeler.length,
    tur: durum.sira[durum.sayac],
    x: nx,
    y: BAVUL.birakmaY,
    vx: 0,
    vy: 0,
    ez: 0,
    sekme: 0,
    yuk: 0,
    riskli: false,
    catlak: false
  });
  durum.hamleler.push(nx);
  durum.sayac += 1;
  durum.evre = 'dusuyor';
  durum.dusmeAdimi = 0;
  durum.iz = [];
  durum.olaylar.push({ tur: 'birak' });
  return true;
}

export function adimla(durum) {
  if (durum.evre === 'dusuyor') {
    const p = P(durum);
    fizikAdimi(durum, true, p);
    durum.dusmeAdimi += 1;
    // Durulma ölçüsü konumdur. Duvara yaslanan eşyanın artık hızı turu uzatmaz.
    if (durum.dusmeAdimi % p.durulmaAraligi === 0) {
      let kayma = 0;
      let ezFarki = 0;
      const yeniIz = [];
      durum.govdeler.forEach((g, i) => {
        const eski = durum.iz[i];
        kayma = Math.max(kayma, eski ? Math.abs(g.x - eski[0]) + Math.abs(g.y - eski[1]) : 99);
        ezFarki = Math.max(ezFarki, Math.abs(ezilmeHedefi(ESYALAR[g.tur].sertlik, g.yuk, p) - g.ez));
        yeniIz.push([g.x, g.y]);
      });
      durum.iz = yeniIz;
      const durdu = kayma < p.durulmaKayma && ezFarki < p.durulmaEz;
      // Geç aşama: düşme bitti, yalnız yavaş sürünme kaldıysa beklenmez. Karar ritmi kopmaz.
      const surunuyor = durum.dusmeAdimi >= p.gecAdim && kayma < p.gecKayma;
      if (durdu || surunuyor || durum.dusmeAdimi >= p.enCokDusmeAdimi) yerlestir(durum, p);
    }
    return true;
  }
  if (durum.evre === 'patladi' && durum.sacilmaAdimi < SACILMA_ADIM) {
    for (const g of durum.govdeler) {
      g.vy += SACILMA_CEKIMI * 0.5 * ADIM;
      g.x += g.vx * ADIM;
      g.y += g.vy * ADIM;
    }
    durum.sacilmaAdimi += 1;
    return true;
  }
  return false;
}

export function oturt(durum) {
  let guvenlik = 0;
  const sinir = P(durum).enCokDusmeAdimi + 10;
  while (durum.evre === 'dusuyor' && guvenlik++ < sinir) adimla(durum);
  return durum;
}

export function sacilmayiBitir(durum) {
  while (durum.evre === 'patladi' && durum.sacilmaAdimi < SACILMA_ADIM) adimla(durum);
  return durum;
}

export function fermuarCek(durum) {
  if (durum.evre !== 'nisan' || durum.govdeler.length === 0) return null;
  durum.fermuar = true;
  const oran = gerilim(durum);
  const tahmin = kapanisTahmini(durum);
  if (tahmin.patlar) {
    const tasiranGovde = durum.govdeler[durum.tasiran ?? durum.govdeler.length - 1];
    durum.sonuc = {
      patladi: true,
      puan: tahmin.puan,
      verim: 0,
      oran,
      esyaSayisi: durum.govdeler.length,
      catlaklar: [],
      tasiran: ESYALAR[tasiranGovde.tur].ad,
      tasiranId: tasiranGovde.id,
      fazla: durum.govdeler.length - tasiranGovde.id
    };
    const r = uretec(tohumSayisi(durum.tohum) ^ Math.imul(durum.govdeler.length, 2654435761));
    const mx = BAVUL.genislik / 2;
    const my = BAVUL.derinlik / 2;
    for (const g of durum.govdeler) {
      let dx = g.x - mx + (r() - 0.5) * 12;
      let dy = g.y - my - 14;
      const boy = uzaklik(P(durum).kesinKok, dx, dy) || 1;
      const hiz = 90 + r() * 90;
      g.vx = (dx / boy) * hiz;
      g.vy = (dy / boy) * hiz - 70;
    }
    durum.sacilmaAdimi = 0;
    durum.evre = 'patladi';
    durum.olaylar.push({ tur: 'patladi' });
    return durum.sonuc;
  }
  const puan = tahmin.puan;
  let alan = 0;
  const catlaklar = [];
  for (const g of durum.govdeler) {
    const t = ESYALAR[g.tur];
    alan += t.alan;
    if (t.kirilgan && g.riskli) {
      g.catlak = true;
      catlaklar.push({ ad: t.ad, tam: t.puan, dusuk: t.catlakPuan });
    }
  }
  durum.kapaliGorunum = kapanisKaresi(durum, 1);
  durum.sonuc = {
    patladi: false,
    puan,
    verim: Math.round((alan / BAVUL_ALANI) * 100),
    oran,
    esyaSayisi: durum.govdeler.length,
    catlaklar,
    tasiran: null,
    tasiranId: null,
    fazla: 0
  };
  durum.evre = 'kapandi';
  durum.olaylar.push({ tur: catlaklar.length ? 'catladi' : 'kapandi' });
  return durum.sonuc;
}

// Fermuarın zorlanıp kaldığı yer. 1 ise sonuna kadar kapanır.
export function fermuarSiniri(durum) {
  const dayanim = P(durum).dayanim;
  if (durum.basinc <= dayanim) return 1;
  return Math.max(0.35, Math.min(0.92, dayanim / durum.basinc));
}

// Kapak f oranında kapanmışken içeriğin sıkışmış görünümü. Durumu değiştirmez.
export function kapanisKaresi(durum, f) {
  const oran = Math.max(0, Math.min(1, f));
  const H = BAVUL.derinlik;
  let ust = 0;
  for (const g of durum.govdeler) ust = Math.min(ust, g.y - yariOlcu(g).hh);
  const acikY = Math.min(ust, 0) - 6;
  const kapakY = acikY + (0 - acikY) * oran;
  const k = ust < kapakY ? (H - kapakY) / (H - ust) : 1;
  const govdeler = durum.govdeler.map((g) => {
    const o = yariOlcu(g);
    const s = ESYALAR[g.tur].sertlik;
    let hh = o.hh * Math.max(0.45, 1 - (1 - k) * (1 - s) * 1.2);
    let y = H - (H - g.y) * k;
    const govdeAlt = H - (H - (g.y + o.hh)) * k;
    y = govdeAlt - hh;
    if (y - hh < kapakY) {
      hh = Math.min(hh, (H - kapakY) / 2);
      y = Math.max(y, kapakY + hh);
    }
    if (y + hh > H) y = H - hh;
    return { id: g.id, x: g.x, y, hw: o.hw, hh };
  });
  return { kapakY, govdeler };
}

// ---------------------------------------------------------------- öğreten geri bildirim

// Oyuncunun kendi hamlelerinde fermuarın en iyi çekileceği an.
// esya: kaçıncı eşyadan sonra (1'den başlar). puan: o an alınacak puan. Hiç kapanmıyorsa null.
export function enIyiDurma(durum) {
  let enIyi = null;
  durum.gecmis.forEach((g, i) => {
    if (g.patlar) return;
    if (!enIyi || g.puan > enIyi.puan) enIyi = { esya: i + 1, puan: g.puan };
  });
  return enIyi;
}

// ---------------------------------------------------------------- ölçerdeki aralık

// Sıradaki eşyanın gerilime en az ve en çok katkısı. Bütün bırakma konumları denenir.
// Hesap parça parça yürür: arayüz her karede birkaç konum dener, ekran donmaz.
export function aralikBaslat(durum) {
  const bos = durum.evre !== 'nisan' || !siradaki(durum) || doluMu(durum) || (P(durum).tasincaDurur && tastiMi(durum));
  return { durum, konumlar: bos ? [] : konumlar(durum), sira: 0, once: gerilim(durum), enAz: Infinity, enCok: -Infinity, tahminler: new Map() };
}

export function aralikIlerlet(a) {
  if (a.sira >= a.konumlar.length) return true;
  const x = a.konumlar[a.sira++];
  const k = kopyala(a.durum);
  k.olaylar.length = 0;
  if (birak(k, x)) {
    oturt(k);
    const oran = gerilim(k);
    a.tahminler.set(x, oran);
    const artis = oran - a.once;
    if (artis < a.enAz) a.enAz = artis;
    if (artis > a.enCok) a.enCok = artis;
  }
  return a.sira >= a.konumlar.length;
}

export function aralikSonucu(a) {
  if (a.sira < a.konumlar.length || a.enAz === Infinity) return null;
  return { enAz: a.enAz, enCok: a.enCok };
}

export function artisAraligi(durum) {
  const a = aralikBaslat(durum);
  while (!aralikIlerlet(a));
  return aralikSonucu(a);
}

// ---------------------------------------------------------------- hedefler

// Akıllı bot: her eşyada denediği konumlardan taşırmayanı, sonra kırılganı çatlatmayanı, sonra en az gerilimi vereni seçer.
// Eşitlikte yığını alçak tutanı, sonra sola yakın olanı alır. Bavulu bir kenardan doldurur. Hedef puanı buradan çıkar.
// Hesap parça parça yürür. botIlerlet bir konum dener ve bitince true döner.
export function botBaslat(tohumMetni, kv = KURAL_SURUMU) {
  return { durum: yeniTur(tohumMetni, { kv }), adaylar: null, sira: 0, secim: null, enIyiTemiz: 0, enIyi: 0, esya: 0, bitti: false };
}

function olcuKucuk(a, b) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] < b[i] - 1e-9) return true;
    if (a[i] > b[i] + 1e-9) return false;
  }
  return false;
}

function botAdaylari(durum) {
  const tum = konumlar(durum);
  const secili = tum.filter((_, i) => i % BOT_SEYREKLIK === 0);
  if (secili[secili.length - 1] !== tum[tum.length - 1]) secili.push(tum[tum.length - 1]);
  return secili;
}

export function botIlerlet(b) {
  if (b.bitti) return true;
  const d = b.durum;
  if (!b.adaylar) {
    if (d.sayac >= d.sira.length || doluMu(d) || tastiMi(d)) {
      b.bitti = true;
      return true;
    }
    b.adaylar = botAdaylari(d);
    b.sira = 0;
    b.secim = null;
  }
  const x = b.adaylar[b.sira++];
  const k = kopyala(d);
  if (birak(k, x)) {
    oturt(k);
    const t = kapanisTahmini(k);
    // Ölçüt sırası: taşmamak, çatlak kaybı, gerilim, yığının tepesi (alçak olan iyi), sola yakınlık.
    let tepe = BAVUL.derinlik;
    for (const g of k.govdeler) tepe = Math.min(tepe, g.y - yariOlcu(g).hh);
    const olcu = [t.patlar ? 1 : 0, t.dusus, k.basinc, -tepe, x];
    const iyi = !b.secim || olcuKucuk(olcu, b.secim.olcu);
    if (iyi) b.secim = { olcu, durum: k, tahmin: t };
  }
  if (b.sira >= b.adaylar.length) {
    if (!b.secim) {
      b.bitti = true;
      return true;
    }
    b.durum = b.secim.durum;
    b.durum.olaylar.length = 0;
    const t = b.secim.tahmin;
    if (!t.patlar) {
      if (t.puan > b.enIyi) b.enIyi = t.puan;
      if (t.dusus === 0 && t.puan > b.enIyiTemiz) {
        b.enIyiTemiz = t.puan;
        b.esya = b.durum.govdeler.length;
      }
    }
    b.adaylar = null;
  }
  return b.bitti;
}

// Üç hedef katmanı. alt: bavulu kapatın. orta: bot puanının yüzde 80'i. ust: bot puanı ve çatlaksız.
// Bot üst hedefe çatlaksız ulaşır. Hedef bu yüzden ulaşılabilir.
export function botSonucu(b) {
  if (!b.bitti) return null;
  const ust = b.enIyiTemiz;
  return { kv: b.durum.kv, orta: Math.max(1, Math.ceil(ust * 0.8)), ust, esya: b.esya, ulasilir: ust > 0 };
}

const hedefBellegi = new Map();
export function hedefler(tohumMetni, kv = KURAL_SURUMU) {
  const anahtar = `${kv}:${tohumMetni}`;
  if (!hedefBellegi.has(anahtar)) {
    const b = botBaslat(tohumMetni, kv);
    while (!botIlerlet(b));
    hedefBellegi.set(anahtar, Object.freeze(botSonucu(b)));
  }
  return hedefBellegi.get(anahtar);
}

// Biten turun kazandığı hedef sayısı, 0 ile 3 arası. hedef: hedefler() çıktısı.
export function hedefSayisi(sonuc, hedef) {
  if (!sonuc || sonuc.patladi) return 0;
  if (!hedef || !hedef.ulasilir || sonuc.puan < hedef.orta) return 1;
  if (sonuc.puan < hedef.ust || sonuc.catlaklar.length > 0) return 2;
  return 3;
}

// ---------------------------------------------------------------- kayıt

const KAYIT_SEMASI = 2;
const AN_ALANLARI = ['sayac', 'govdeler', 'evre', 'basinc', 'hacimBasinci', 'tasiran', 'sacilmaAdimi', 'sonuc', 'kapaliGorunum', 'gecmis'];

// Kayıt: hamleler, kural sürümü ve yerleşmiş durumun anlık görüntüsü.
// Açılışta fizik yeniden oynatılmaz. Kural sayıları değişse de kayıt aynı açılır.
export function kaydet(durum) {
  let d = durum;
  if (d.evre === 'dusuyor') d = oturt(kopyala(d));
  else if (d.evre === 'patladi' && d.sacilmaAdimi < SACILMA_ADIM) d = sacilmayiBitir(kopyala(d));
  const an = {};
  for (const ad of AN_ALANLARI) an[ad] = d[ad];
  return { s: KAYIT_SEMASI, kv: durum.kv, tohum: durum.tohum, hamleler: [...durum.hamleler], fermuar: durum.fermuar, an: JSON.parse(JSON.stringify(an)) };
}

export function tekrarOynat(tohumMetni, hamleler, fermuar = false, kv = KURAL_SURUMU) {
  const durum = yeniTur(tohumMetni, { kv });
  for (const x of hamleler) {
    if (!birak(durum, x)) throw new Error('geçersiz hamle');
    oturt(durum);
  }
  if (fermuar) {
    if (!fermuarCek(durum)) throw new Error('geçersiz fermuar');
    sacilmayiBitir(durum);
  }
  durum.olaylar.length = 0;
  return durum;
}

const sayiMi = (v) => typeof v === 'number' && Number.isFinite(v);

function hamlelerGecerli(kayit) {
  return (
    kayit &&
    typeof kayit.tohum === 'string' &&
    Array.isArray(kayit.hamleler) &&
    kayit.hamleler.length <= SIRA_UZUNLUGU &&
    kayit.hamleler.every(sayiMi)
  );
}

function anGecerli(kayit) {
  const an = kayit.an;
  if (!an || typeof an !== 'object' || !Array.isArray(an.govdeler) || an.govdeler.length !== kayit.hamleler.length) return false;
  if (!sayiMi(an.basinc) || !sayiMi(an.hacimBasinci) || an.sayac !== kayit.hamleler.length) return false;
  if (!['nisan', 'kapandi', 'patladi'].includes(an.evre)) return false;
  if ((an.evre === 'nisan') !== (kayit.fermuar !== true)) return false;
  if (an.evre !== 'nisan' && (!an.sonuc || !sayiMi(an.sonuc.puan) || !Array.isArray(an.sonuc.catlaklar))) return false;
  const sira = siraUret(kayit.tohum);
  return an.govdeler.every((g, i) => g && g.tur === sira[i] && g.id === i && [g.x, g.y, g.vx, g.vy, g.ez, g.yuk, g.sekme].every(sayiMi));
}

// Kayıttan durum. Açılamazsa null döner. Eski şema (s:1) kendi kural sürümüyle yeniden oynatılır.
export function yukle(kayit) {
  try {
    if (!hamlelerGecerli(kayit)) return null;
    if (kayit.s === 1) return tekrarOynat(kayit.tohum, kayit.hamleler, kayit.fermuar === true, 1);
    if (kayit.s !== KAYIT_SEMASI) return null;
    const bilinir = surumBilinir(kayit.kv);
    if (anGecerli(kayit)) {
      // Biten tur sürümü bilinmese de sonucuyla açılır. Yarım tur yalnız bilinen sürümle sürer.
      if (!bilinir && kayit.an.evre === 'nisan') return null;
      const durum = yeniTur(kayit.tohum, { kv: kayit.kv });
      if (!bilinir) durum.kv = kayit.kv;
      Object.assign(durum, JSON.parse(JSON.stringify(kayit.an)));
      if (!Array.isArray(durum.gecmis)) durum.gecmis = [];
      durum.hamleler = [...kayit.hamleler];
      durum.fermuar = kayit.fermuar === true;
      return durum;
    }
    // Anlık görüntü bozuksa hamleler aynı kural sürümüyle yeniden oynatılır.
    return bilinir ? tekrarOynat(kayit.tohum, kayit.hamleler, kayit.fermuar === true, kayit.kv) : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- fizik

function yukVeEzilme(durum, yumusat, p) {
  const gs = durum.govdeler;
  const olcu = gs.map(yariOlcu);
  const sira = gs.map((_, i) => i).sort((a, b) => gs[a].y + olcu[a].hh - (gs[b].y + olcu[b].hh) || a - b);
  for (const g of gs) g.yuk = 0;
  for (const j of sira) {
    const ust = gs[j];
    const oj = olcu[j];
    const altY = ust.y + oj.hh;
    let toplamPay = 0;
    const destek = [];
    for (let i = 0; i < gs.length; i++) {
      if (i === j) continue;
      const alt = gs[i];
      if (alt.y <= ust.y) continue;
      const oi = olcu[i];
      const ort = Math.min(ust.x + oj.hw, alt.x + oi.hw) - Math.max(ust.x - oj.hw, alt.x - oi.hw);
      if (ort <= 0.5) continue;
      if (Math.abs(alt.y - oi.hh - altY) > p.temasPayi) continue;
      destek.push([i, ort]);
      toplamPay += ort;
    }
    if (!destek.length) continue;
    const agirlik = ESYALAR[ust.tur].kutle + ust.yuk;
    for (const [i, ort] of destek) gs[i].yuk += (agirlik * ort) / toplamPay;
  }
  for (let i = 0; i < gs.length; i++) {
    const g = gs[i];
    const hedef = ezilmeHedefi(ESYALAR[g.tur].sertlik, g.yuk, p);
    const yeni = yumusat ? g.ez + (hedef - g.ez) * p.ezHizi : hedef;
    if (yeni !== g.ez) {
      const alt = g.y + olcu[i].hh;
      g.ez = yeni;
      g.y = alt - yariOlcu(g).hh; // taban yerinde kalır, üst aşağı iner
    }
  }
}

function duvar(g, o, hizla, surtun, p) {
  if (g.x - o.hw < 0) {
    g.x = o.hw;
    if (hizla && g.vx < 0) g.vx = 0;
  } else if (g.x + o.hw > BAVUL.genislik) {
    g.x = BAVUL.genislik - o.hw;
    if (hizla && g.vx > 0) g.vx = 0;
  }
  if (g.y + o.hh > BAVUL.derinlik) {
    g.y = BAVUL.derinlik - o.hh;
    if (hizla) {
      if (g.vy > 0) g.vy = 0;
      if (surtun) g.vx *= 1 - p.surtunme;
    }
  }
}

// a'dan b'ye normal ve iç içe geçme derinliği. Temas yoksa null.
// Math.hypot tarayıcıdan tarayıcıya son basamakta değişir. Karekök değişmez.
// Sürüm 1 eski kayıtlar aynı açılsın diye eski hesabı kullanır.
const uzaklik = (kesin, x, y) => (kesin ? Math.sqrt(x * x + y * y) : Math.hypot(x, y));

function temas(a, oa, da, b, ob, db, kesin) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (da && db) {
    const uzak = uzaklik(kesin, dx, dy);
    const d = oa.hw + ob.hw - uzak;
    if (d <= 0) return null;
    return uzak > 1e-9 ? [dx / uzak, dy / uzak, d] : [0, -1, d];
  }
  if (!da && !db) return kutuTemasi(dx, dy, oa, ob);
  // daire ile kutu
  const daire = da ? a : b;
  const kutu = da ? b : a;
  const od = da ? oa : ob;
  const ok = da ? ob : oa;
  const yon = da ? 1 : -1;
  const cx = Math.max(kutu.x - ok.hw, Math.min(kutu.x + ok.hw, daire.x));
  const cy = Math.max(kutu.y - ok.hh, Math.min(kutu.y + ok.hh, daire.y));
  const ex = cx - daire.x;
  const ey = cy - daire.y;
  const uzak = uzaklik(kesin, ex, ey);
  if (uzak < 1e-9) {
    const t = kutuTemasi(kutu.x - daire.x, kutu.y - daire.y, od, ok);
    return t ? [t[0] * yon, t[1] * yon, t[2]] : null;
  }
  const d = od.hw - uzak;
  if (d <= 0) return null;
  return [(ex / uzak) * yon, (ey / uzak) * yon, d];
}

function kutuTemasi(dx, dy, oa, ob) {
  const ox = oa.hw + ob.hw - Math.abs(dx);
  const oy = oa.hh + ob.hh - Math.abs(dy);
  if (ox <= 0 || oy <= 0) return null;
  if (ox < oy) return [dx >= 0 ? 1 : -1, 0, ox];
  return [0, dy > 0 ? 1 : -1, oy];
}

function ciftCoz(durum, a, oa, b, ob, hizla, ilkTur, p) {
  // Hızlı eleme: kutuları değmeyen çift için hesap yapılmaz. Eski sürümde kapalıdır, son basamak aynı kalsın diye.
  if (p.hizliEleme && (Math.abs(b.x - a.x) >= oa.hw + ob.hw || Math.abs(b.y - a.y) >= oa.hh + ob.hh)) return;
  const ta = ESYALAR[a.tur];
  const tb = ESYALAR[b.tur];
  const t = temas(a, oa, ta.sekil === 'daire', b, ob, tb.sekil === 'daire', p.kesinKok);
  if (!t) return;
  const [nx, ny, d] = t;
  const toplam = ta.kutle + tb.kutle;
  const pa = tb.kutle / toplam;
  const pb = ta.kutle / toplam;
  // Düşey ayrılma yalnız üstteki gövdeyi kaldırır. Yığın böyle sağlam durur.
  if (ny > 0) a.y -= ny * d;
  else if (ny < 0) b.y += ny * d;
  a.x -= nx * d * pa;
  b.x += nx * d * pb;
  if (!hizla) return;
  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (Math.abs(ny) >= 0.5) {
    const ust = ny > 0 ? a : b;
    const alt = ny > 0 ? b : a;
    const oAlt = ny > 0 ? ob : oa;
    if (vn < 0) {
      const isaret = ust === a ? 1 : -1;
      ust.vx += nx * vn * isaret;
      ust.vy += ny * vn * isaret;
      if (-vn > 40) {
        const siddet = Math.min(1, -vn / 320);
        ust.sekme = Math.max(ust.sekme, siddet * (1 - ESYALAR[ust.tur].sertlik));
        alt.sekme = Math.max(alt.sekme, siddet * (1 - ESYALAR[alt.tur].sertlik));
        durum.olaylar.push({ tur: 'carpma', siddet, sert: ESYALAR[ust.tur].sertlik });
      }
    }
    if (ilkTur) {
      ust.vx += (alt.vx - ust.vx) * p.surtunme;
      // Ağırlık merkezi desteğin dışındaysa eşya kenardan kayar.
      if (Math.abs(nx) < 0.3 && Math.abs(ust.x - alt.x) > oAlt.hw) {
        ust.vx += (ust.x > alt.x ? 1 : -1) * p.kaymaIvmesi * ADIM;
      }
    }
  } else if (vn < 0) {
    a.vx += nx * vn * pa;
    a.vy += ny * vn * pa;
    b.vx -= nx * vn * pb;
    b.vy -= ny * vn * pb;
  }
}

function fizikAdimi(durum, hizla, p) {
  const gs = durum.govdeler;
  yukVeEzilme(durum, hizla, p);
  if (hizla) {
    for (const g of gs) {
      g.vy += p.yercekimi * ADIM;
      g.x += g.vx * ADIM;
      g.y += g.vy * ADIM;
      g.sekme = g.sekme < 0.01 ? 0 : g.sekme * 0.92;
    }
  }
  const olcu = gs.map(yariOlcu);
  const sira = gs.map((_, i) => i).sort((a, b) => gs[b].y + olcu[b].hh - (gs[a].y + olcu[a].hh) || a - b);
  for (let tur = 0; tur < p.tekrar; tur++) {
    for (const i of sira) duvar(gs[i], olcu[i], hizla, tur === 0, p);
    for (let q = 0; q < sira.length; q++) {
      for (let r = q + 1; r < sira.length; r++) {
        const i = sira[q];
        const j = sira[r];
        ciftCoz(durum, gs[i], olcu[i], gs[j], olcu[j], hizla, tur === 0, p);
      }
    }
  }
  for (const i of sira) duvar(gs[i], olcu[i], hizla, false, p);
}

function basincHesapla(durum, p) {
  let hacim = 0;
  let tasma = 0;
  for (const g of durum.govdeler) {
    const t = ESYALAR[g.tur];
    const o = yariOlcu(g);
    hacim += t.alan * t.agirlik;
    // Taşma çizgisi kapak çizgisinin kapakPayi kadar altındadır. Çizgiyi aşan kısım sıkışır.
    const ust = Math.max(0, Math.min(2 * o.hh, p.kapakPayi - (g.y - o.hh)));
    tasma += 2 * o.hw * ust * t.agirlik;
  }
  return { hacim: hacim / BAVUL_ALANI, tasma: (tasma * p.tasmaKatsayisi) / BAVUL_ALANI };
}

function yerlestir(durum, p) {
  for (const g of durum.govdeler) {
    g.vx = 0;
    g.vy = 0;
    g.sekme = 0;
  }
  for (let i = 0; i < 24; i++) fizikAdimi(durum, false, p);
  durum.iz = [];
  yukVeEzilme(durum, false, p);
  const b = basincHesapla(durum, p);
  const hesap = b.hacim + b.tasma;
  const onceOran = durum.basinc / p.dayanim;
  durum.hacimBasinci = b.hacim;
  durum.basinc = Math.max(durum.basinc, hesap); // gerilen kumaş geri toplanmaz
  if (durum.tasiran === null && durum.basinc > p.dayanim) durum.tasiran = durum.govdeler.length - 1;
  const oran = durum.basinc / p.dayanim;
  for (const g of durum.govdeler) {
    const t = ESYALAR[g.tur];
    if (!t.kirilgan) continue;
    const o = yariOlcu(g);
    const ustOran = Math.max(0, -(g.y - o.hh)) / (2 * o.hh);
    g.riskli = g.riskli || oran >= p.catlamaEsigi || ustOran > p.ustRisk || g.yuk > p.catlamaYuku;
  }
  durum.evre = 'nisan';
  const tahmin = kapanisTahmini(durum);
  const oncekiPuan = durum.gecmis.length ? durum.gecmis[durum.gecmis.length - 1] : null;
  durum.gecmis.push({ puan: tahmin.puan, patlar: tahmin.patlar, oran });
  durum.olaylar.push({ tur: 'oturdu', oran, artis: tahmin.patlar || (oncekiPuan && oncekiPuan.patlar) ? 0 : tahmin.puan - (oncekiPuan ? oncekiPuan.puan : 0) });
  // Eşik olayı tur boyunca en çok bir kez gelir: gerilim geri inmez.
  if (onceOran < p.catlamaEsigi && oran >= p.catlamaEsigi && oran <= 1) durum.olaylar.push({ tur: 'esik', oran });
  if (onceOran <= 1 && oran > 1) durum.olaylar.push({ tur: 'tasti', oran });
}
