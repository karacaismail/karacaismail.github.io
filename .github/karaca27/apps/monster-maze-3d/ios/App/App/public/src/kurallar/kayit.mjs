// Cihazdaki kayıt. Anahtar ve eski alanlar (completed, stars, scores, highestUnlocked) korunur.
// Sürüm 2 yalnız alan ekler: surum, enIyiSure (ms), hedefler.
// Okunan her kayıt doğrulanır. Eski yıldız ve açılmış bölüm asla azalmaz.
import { hedefSayisi } from './hedefler.mjs';

export const ANAHTAR = 'monsterMaze3D';
export const AYAR_ANAHTARI = 'monsterMaze3D.ayarlar';
export const BOZUK_YEDEK = ANAHTAR + '.bozuk';
export const SURUM = 2;
const N = 9;
const AZAMI_PUAN = 1e9;
const AZAMI_SURE = 24 * 3600 * 1000;

const bosHedef = () => ({ kapi: false, tas: false, sure: false });

export function bosKayit() {
  return {
    surum: SURUM,
    completed: Array(N).fill(false),
    stars: Array(N).fill(0),
    scores: Array(N).fill(0),
    highestUnlocked: 0,
    enIyiSure: Array(N).fill(null),
    hedefler: Array.from({ length: N }, bosHedef),
  };
}

const dizi = (x) => (Array.isArray(x) ? x : []);
const tamSayi = (x, en, cok) => {
  const n = typeof x === 'number' && Number.isFinite(x) ? x : 0;
  return Math.min(cok, Math.max(en, Math.ceil(n)));
};

// Ham metni güvenli kayda çevirir. durum: 'bos' | 'gecerli' | 'goc' | 'bozuk'
export function gocEt(ham) {
  if (ham === null || ham === undefined || ham === '') return { kayit: bosKayit(), durum: 'bos' };
  let veri;
  try { veri = JSON.parse(ham); } catch { return { kayit: bosKayit(), durum: 'bozuk' }; }
  if (!veri || typeof veri !== 'object' || Array.isArray(veri)) return { kayit: bosKayit(), durum: 'bozuk' };

  const eskiSurum = veri.surum !== SURUM;
  const k = bosKayit();
  const completed = dizi(veri.completed), stars = dizi(veri.stars), scores = dizi(veri.scores);
  const sureler = dizi(veri.enIyiSure), hedefler = dizi(veri.hedefler);
  let enYuksekBiten = -1;
  for (let i = 0; i < N; i++) {
    k.stars[i] = tamSayi(stars[i], 0, 3);
    k.completed[i] = completed[i] === true || k.stars[i] > 0;
    k.scores[i] = tamSayi(scores[i], 0, AZAMI_PUAN);
    const s = sureler[i];
    k.enIyiSure[i] = typeof s === 'number' && Number.isFinite(s) && s > 0 ? Math.min(AZAMI_SURE, Math.round(s)) : null;
    const h = hedefler[i] && typeof hedefler[i] === 'object' ? hedefler[i] : {};
    k.hedefler[i] = { kapi: h.kapi === true, tas: h.tas === true, sure: h.sure === true };
    if (k.completed[i]) {
      enYuksekBiten = i;
      k.hedefler[i].kapi = true;
    }
    // Eski sürümde yıldız yalnız süreye bakardı. Eski yıldızlar hedef olarak sayılır:
    // 2 yıldız süre hedefini, 3 yıldız taş hedefini de kazanılmış gösterir. Böylece hiçbir yıldız kaybolmaz.
    if (eskiSurum) {
      if (k.stars[i] >= 2) k.hedefler[i].sure = true;
      if (k.stars[i] >= 3) k.hedefler[i].tas = true;
    }
    // Yıldız, kazanılan hedef sayısından az olamaz.
    k.stars[i] = Math.max(k.stars[i], hedefSayisi(k.hedefler[i]));
  }
  const acik = tamSayi(veri.highestUnlocked, 0, N - 1);
  k.highestUnlocked = Math.min(N - 1, Math.max(acik, enYuksekBiten + 1));
  return { kayit: k, durum: eskiSurum ? 'goc' : 'gecerli' };
}

// Bölüm kartında görünen yıldız. Eski yıldız ile yeni hedeflerin büyüğüdür.
export const yildiz = (kayit, i) => Math.max(kayit.stars[i] || 0, hedefSayisi(kayit.hedefler[i]));

// Kazanılan koşuyu kayda işler. Girdi kaydı değişmez, yeni kayıt döner.
export function sonucuIsle(kayit, idx, sonuc) {
  const k = JSON.parse(JSON.stringify(kayit));
  const onceki = k.hedefler[idx];
  const yeniHedefler = [];
  for (const ad of ['kapi', 'tas', 'sure']) {
    if (sonuc.hedefler[ad] && !onceki[ad]) { onceki[ad] = true; yeniHedefler.push(ad); }
  }
  k.completed[idx] = true;
  k.stars[idx] = Math.max(k.stars[idx], hedefSayisi(onceki));
  const puan = tamSayi(sonuc.puan, 0, AZAMI_PUAN);
  const sure = Math.max(1, Math.round(sonuc.sureMs));
  const rekor = {
    puan: puan > k.scores[idx],
    sure: k.enIyiSure[idx] === null || sure < k.enIyiSure[idx],
  };
  if (rekor.puan) k.scores[idx] = puan;
  if (rekor.sure) k.enIyiSure[idx] = sure;
  k.highestUnlocked = Math.min(N - 1, Math.max(k.highestUnlocked, idx + 1));
  return { kayit: k, rekor, yeniHedefler };
}

export function kayitOku(depo) {
  let ham = null;
  try { ham = depo.getItem(ANAHTAR); } catch { return bosKayit(); }
  const { kayit, durum } = gocEt(ham);
  if (durum === 'bozuk') {
    // Okunamayan veri silinmez, ayrı anahtarda bekler.
    try { depo.setItem(BOZUK_YEDEK, ham); } catch { /* yedek yazılamazsa oyun yine açılır */ }
  }
  return kayit;
}

export function kayitYaz(depo, kayit) {
  try {
    depo.setItem(ANAHTAR, JSON.stringify(kayit));
    return true;
  } catch {
    return false;
  }
}

// ---- Ayarlar (ayrı anahtar) ----

export function varsayilanAyar() {
  return {
    surum: 1,
    ses: true,
    titresim: true,
    hareketAzalt: false,
    yonDugmeleri: false,   // true: yön düğmeleri her zaman görünür
    gorulen: {},           // bir kez gösterilen açıklamalar: ogretici, duvar, fog, lava, ice, wind, darkness
  };
}

export function ayarOku(depo) {
  const a = varsayilanAyar();
  try {
    const veri = JSON.parse(depo.getItem(AYAR_ANAHTARI));
    if (veri && typeof veri === 'object' && !Array.isArray(veri)) {
      for (const ad of ['ses', 'titresim', 'hareketAzalt', 'yonDugmeleri']) {
        if (typeof veri[ad] === 'boolean') a[ad] = veri[ad];
      }
      if (veri.gorulen && typeof veri.gorulen === 'object') {
        for (const [ad, deger] of Object.entries(veri.gorulen)) {
          if (deger === true && /^[a-z]{1,16}$/.test(ad)) a.gorulen[ad] = true;
        }
      }
    }
  } catch { /* bozuk ayar varsayılana döner */ }
  return a;
}

export function ayarYaz(depo, ayar) {
  try {
    depo.setItem(AYAR_ANAHTARI, JSON.stringify(ayar));
    return true;
  } catch {
    return false;
  }
}
