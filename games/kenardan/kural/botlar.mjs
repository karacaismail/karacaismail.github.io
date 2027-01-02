// Kenardan: botlar ve çözücüler. Saf işlevler. Rastgelelik dışarıdan tohumlu verilir.
import { adim, isabetHucre, kalanTas, bittiMi, BOS, ORTAK, KAZIK, YONLER, EN_COK_RENK, ORTAK_ESIK } from './kural.mjs';

const TUM_YONLER = [0, 1, 2, 3];

export function hamleMetni(yon, sira) {
  return (yon < 2 ? 'S' : 'K') + (sira + 1) + YONLER[yon];
}

function anahtar(hucre) {
  return String.fromCharCode.apply(null, hucre);
}

// Kabul edilen bütün hamleler, sonuç durumlarıyla.
export function hamleler(durum, yonler = TUM_YONLER) {
  const liste = [];
  if (durum.bitirildi || durum.fiske <= 0) return liste;
  for (const yon of yonler) {
    const n = yon < 2 ? durum.h : durum.w;
    for (let sira = 0; sira < n; sira++) {
      const s = adim(durum, yon, sira, false);
      if (s) liste.push({ yon, sira, sonraki: s });
    }
  }
  return liste;
}

// Arama için hamleler: aynı sonucu vereceği önceden bilinen hamleler atlanır.
// Aynı yönde aynı gruba değen iki fiske aynı tahtayı bırakır (ortak taş doğmuyorsa).
// Aynı yönde hiçbir şey götürmeyen bütün fiskeler aynı tahtayı bırakır.
function aramaHamleleri(durum, yonler) {
  const liste = [];
  if (durum.bitirildi || durum.fiske <= 0) return liste;
  const hucre = durum.hucre;
  const isaret = new Uint8Array(hucre.length);
  for (const yon of yonler) {
    const n = yon < 2 ? durum.h : durum.w;
    const damga = yon + 1;
    let bos = 0; // 0 bilinmiyor, 1 görüldü
    for (let sira = 0; sira < n; sira++) {
      const bas = isabetHucre(durum, yon, sira);
      const v = bas < 0 ? 0 : hucre[bas];
      const kesinBos = v === BOS || v === KAZIK;
      if (kesinBos && bos) continue;
      if (v >= 1 && v <= EN_COK_RENK && isaret[bas] === damga) continue;
      const s = adim(durum, yon, sira, false);
      if (s === null) { bos = 1; continue; }
      if (s.sonGiden === 0) { if (bos) continue; bos = 1; }
      else if (!s.sonOrtak) { const g = s.sonGrup; for (let k = 0; k < g.length; k++) isaret[g[k]] = damga; }
      liste.push({ yon, sira, sonraki: s });
    }
  }
  return liste;
}

// Aynı tahtayı bırakan hamleler tek sayılır (eşdeğerler birleşir).
export function farkliHamleler(durum, yonler = TUM_YONLER) {
  const gorulen = new Map();
  for (const h of hamleler(durum, yonler)) {
    const k = anahtar(h.sonraki.hucre);
    const onceki = gorulen.get(k);
    if (onceki) onceki.esdeger++;
    else gorulen.set(k, { ...h, anahtar: k, esdeger: 1 });
  }
  return [...gorulen.values()];
}

// ---------- Basit oyuncular ----------

// secici(durum, adaylar, rnd, tur) -> aday ya da null (oyuncu durur)
export function oyna(durum, secici, rnd) {
  let d = durum;
  const yol = [];
  for (let tur = 0; ; tur++) {
    if (kalanTas(d) === 0) break;
    const adaylar = hamleler(d);
    if (!adaylar.length) break;
    const s = secici(d, adaylar, rnd, tur);
    if (!s) break;
    yol.push(hamleMetni(s.yon, s.sira));
    d = s.sonraki;
  }
  return { durum: d, hamleler: yol };
}

const sec = (liste, rnd) => liste[rnd.tam(liste.length)];

function enCok(adaylar, rnd) {
  let en = -1, liste = [];
  for (const a of adaylar) {
    const g = a.sonraki.sonGiden;
    if (g > en) { en = g; liste = [a]; } else if (g === en) liste.push(a);
  }
  return liste.length ? sec(liste, rnd) : null;
}

// Rastgele: durumu değiştiren hamlelerden eşit olasılıkla seçer.
export const rastgeleSecici = (d, adaylar, rnd) => sec(adaylar, rnd);
// Açgözlü: o an en çok taş götüren hamle, eşitlikte rastgele.
export const acgozluSecici = (d, adaylar, rnd) => enCok(adaylar, rnd);
// Hep aynı yön: yalnız o yöne fiske atar, o yönde en çok taş götüreni seçer.
export const ayniYonSecici = (yon) => (d, adaylar, rnd) => enCok(adaylar.filter((a) => a.yon === yon), rnd);
// Yönleri sırayla çevir: > v < ^. O yönde hamle yoksa sıradaki yöne geçer.
const DONGU = [0, 2, 1, 3];
export const siraylaSecici = (d, adaylar, rnd, tur) => {
  for (let k = 0; k < 4; k++) {
    const yon = DONGU[(tur + k) % 4];
    const s = enCok(adaylar.filter((a) => a.yon === yon), rnd);
    if (s) return s;
  }
  return null;
};
// En küçük grup önce: taş götüren hamlelerden en az götüreni seçer. Yoksa rastgele boş fiske.
export const enKucukSecici = (d, adaylar, rnd) => {
  let en = 1e9, liste = [];
  for (const a of adaylar) {
    const g = a.sonraki.sonGiden;
    if (g < 2) continue;
    if (g < en) { en = g; liste = [a]; } else if (g === en) liste.push(a);
  }
  return liste.length ? sec(liste, rnd) : sec(adaylar, rnd);
};
// En büyük grup önce: açgözlü ile aynı karar.
export const enBuyukSecici = acgozluSecici;

export const rastgeleBot = (durum, rnd) => oyna(durum, rastgeleSecici, rnd);
export const acgozluBot = (durum, rnd) => oyna(durum, acgozluSecici, rnd);

// ---------- Planlayan bot (ışın araması) ----------

// Sezgi: renk öbeği sayısı (her fiske en çok bir öbek götürür) ve kalan taş.
// Ortak taşı olmayan tahtada tek kalmış renk tam temizliği imkânsız kılar, ağır ceza alır.
let sBoy = 64;
let sGorul = new Uint32Array(sBoy);
let sYigin = new Int32Array(sBoy);
let sDamga = 0;
function sezgi(d) {
  const { w, h, hucre } = d;
  const n = w * h;
  if (n > sBoy) { sBoy = n; sGorul = new Uint32Array(n); sYigin = new Int32Array(n); sDamga = 0; }
  if (sDamga > 4000000000) { sGorul.fill(0); sDamga = 0; }
  const gorul = sGorul, yigin = sYigin;
  const kalici = ++sDamga; // renkli taş bir kez sayılır
  const sayi = [0, 0, 0, 0, 0, 0, 0, 0];
  let obek = 0, tekil = 0, kalan = 0;
  for (let b = 0; b < n; b++) {
    const v = hucre[b];
    if (v === BOS || v === KAZIK) continue;
    kalan++; sayi[v]++;
    if (v === ORTAK || gorul[b] === kalici) continue;
    const gecici = ++sDamga; // ortak taş başka rengin öbeğine de katılabilir
    let boy = 0, ust = 0;
    yigin[ust++] = b; gorul[b] = kalici;
    while (ust > 0) {
      const i = yigin[--ust]; boy++;
      const x = i % w;
      for (let k = 0; k < 4; k++) {
        let j;
        if (k === 0) { if (x === 0) continue; j = i - 1; }
        else if (k === 1) { if (x === w - 1) continue; j = i + 1; }
        else if (k === 2) { if (i < w) continue; j = i - w; }
        else { if (i >= n - w) continue; j = i + w; }
        const g = gorul[j];
        if (g === kalici || g === gecici) continue;
        const u = hucre[j];
        if (u === v) { gorul[j] = kalici; yigin[ust++] = j; }
        else if (u === ORTAK) { gorul[j] = gecici; yigin[ust++] = j; }
      }
    }
    obek++;
    if (boy === 1) tekil++;
  }
  let olu = 0, tekRenk = false, buyukRenk = false;
  for (let r = 1; r <= EN_COK_RENK; r++) { if (sayi[r] === 1) tekRenk = true; else if (sayi[r] >= ORTAK_ESIK) buyukRenk = true; }
  if (sayi[ORTAK] === 0) {
    const ceza = d.ortakAcik ? 0.5 : 1;
    for (let r = 1; r <= EN_COK_RENK; r++) if (sayi[r] === 1) olu += ceza;
  }
  // Çıkmaz: bir renkten tek taş kaldı, tahtada ortak taş yok ve yeni ortak taş doğuracak kadar büyük renk de yok.
  // Böyle bir tahta hiçbir hamleyle tam boşalmaz.
  const cikmaz = tekRenk && sayi[ORTAK] === 0 && !(d.ortakAcik && buyukRenk);
  return { kalan, obek, tekil, olu, cikmaz };
}

export const SEZGI_AGIRLIK = Object.freeze({ kalan: 1, obek: 3, tekil: 1, olu: 12, cikmaz: 1000 });

// Bir tahtanın sezgi puanı. Küçük olan iyidir. Planlayan bot ve oyuncu modeli aynı puanı kullanır.
export function tahtaPuani(d, A = SEZGI_AGIRLIK) {
  const s = sezgi(d);
  return s.kalan * A.kalan + s.obek * A.obek + s.tekil * A.tekil + s.olu * A.olu + (s.cikmaz ? A.cikmaz : 0);
}

// Oyuncu modeli: "derinlik" hamle ileri bakar ve en iyi tahtayı bırakan hamleyi seçer.
// "yanilma" olasılığıyla rastgele bir hamle yapar. Eşitlikte rastgele seçer.
// Bu bir bot modelidir. İnsan ölçümü değildir.
export const oyuncuSecici = (yanilma, derinlik = 1) => (d, adaylar, rnd) => {
  if (rnd.tam(1000) < yanilma * 1000) return sec(adaylar, rnd);
  let en = Infinity, liste = [];
  for (const a of adaylar) {
    let p = kalanTas(a.sonraki) === 0 ? -1 : tahtaPuani(a.sonraki);
    if (derinlik > 1 && p >= 0) {
      for (const b of hamleler(a.sonraki)) {
        const q = kalanTas(b.sonraki) === 0 ? -1 : tahtaPuani(b.sonraki);
        if (q < p) p = q;
      }
    }
    if (p < en) { en = p; liste = [a]; } else if (p === en) liste.push(a);
  }
  return sec(liste, rnd);
};

// ---------- Geri alma kullanan oyuncu ----------

// Adayın bir hamle sonraki puanı. Küçük olan iyidir. Boşalan tahta en iyisidir.
export const adayPuani = (a) => (kalanTas(a.sonraki) === 0 ? -1 : tahtaPuani(a.sonraki));

// Oyundaki "Geri alın" düğmesini kullanan oyuncu modeli. Deneme başına "hak" kadar geri alır (oyunda 3).
// İki durumda geri alır:
//   1. Tur geçemeden bittiyse. Son hamleyi geri alır ve başka hamle dener (sonuç yaprağındaki "Son hamleyi geri alın").
//   2. İsteğe bağlı: yaptığı hamle, görebildiği en iyi hamleden kötü bir tahta bıraktıysa. Bunu "farkEtme" olasılığıyla fark eder.
//      Varsayılan 0'dır: model yalnız birinci durumu kullanır. O zaman aynı tohumda geri almayan modelin geçtiği her oyunu geçer.
// Geri alınan hamle fiske harcamaz (oyundaki gibi) ve aynı tahtada yeniden seçilmez.
// hak 0 iken oyna() ile aynı oyunu oynar. Bu bir bot modelidir. İnsan ölçümü değildir.
// Döner: { durum, hamleler, geriAlma (kullanılan hak) }
export function geriAlarakOyna(durum, secici, rnd, secenek = {}) {
  const hak = secenek.hak ?? 3;
  const farkEtme = secenek.farkEtme ?? 0;
  let kalan = hak;
  let d = durum;
  let yasak = new Set();
  const yol = [];
  const yigin = [];
  for (let tur = 0; ; tur++) {
    if (kalanTas(d) === 0) break;
    let adaylar = hamleler(d);
    if (yasak.size) adaylar = adaylar.filter((a) => !yasak.has(hamleMetni(a.yon, a.sira)));
    if (!adaylar.length) {
      if (kalanTas(d) > d.izin && kalan > 0 && yigin.length) {
        const onceki = yigin.pop();
        yasak = onceki.yasak;
        yasak.add(yol.pop());
        d = onceki.durum;
        kalan--;
        continue;
      }
      break;
    }
    const s = secici(d, adaylar, rnd, tur);
    if (!s) break;
    const ad = hamleMetni(s.yon, s.sira);
    if (farkEtme > 0 && kalan > 0 && adaylar.length > 1) {
      let en = Infinity;
      for (const a of adaylar) { const p = adayPuani(a); if (p < en) en = p; }
      if (adayPuani(s) > en && rnd.tam(1000) < farkEtme * 1000) { yasak.add(ad); kalan--; continue; }
    }
    yigin.push({ durum: d, yasak });
    yol.push(ad);
    d = s.sonraki;
    yasak = new Set();
  }
  return { durum: d, hamleler: yol, geriAlma: hak - kalan };
}

// Işın araması. Önce kalan taşı, sonra fiske sayısını en aza indirir.
// secenek: genislik (64), yonler (izinli yönler), enFazla (fiske sınırı), agirlik,
// erkenDur (ışındaki bütün tahtalar çıkmazsa aramayı keser. Sonuç değişmez, yalnız boşa arama kısalır).
// Döner: { hamleler, kalan, fiske, temiz, durum, dugum (bakılan tahta sayısı) }
export function planla(durum, secenek = {}) {
  const genislik = secenek.genislik ?? 64;
  const yonler = secenek.yonler ?? TUM_YONLER;
  const enFazla = Math.min(secenek.enFazla ?? durum.fiske, durum.fiske);
  const A = secenek.agirlik ?? SEZGI_AGIRLIK;
  const kok = { durum, onceki: null, yon: -1, sira: -1 };
  let eniyi = { dugum: kok, kalan: kalanTas(durum), derinlik: 0 };
  const yolCikar = (dugum) => {
    const yol = [];
    for (let n = dugum; n.onceki; n = n.onceki) yol.push(hamleMetni(n.yon, n.sira));
    return yol.reverse();
  };
  const bitir = () => ({
    hamleler: yolCikar(eniyi.dugum), kalan: eniyi.kalan, fiske: eniyi.derinlik,
    temiz: eniyi.kalan === 0, durum: eniyi.dugum.durum, dugum: bakilan,
  });
  let bakilan = 0;
  if (eniyi.kalan === 0) return bitir();
  const gorulen = new Set([anahtar(durum.hucre)]);
  let isin = [kok];
  for (let derinlik = 1; derinlik <= enFazla && isin.length; derinlik++) {
    const adaylar = [];
    for (const dugum of isin) {
      for (const h of aramaHamleleri(dugum.durum, yonler)) {
        const k = anahtar(h.sonraki.hucre);
        if (gorulen.has(k)) continue;
        gorulen.add(k);
        const s = sezgi(h.sonraki);
        bakilan++;
        const cocuk = { durum: h.sonraki, onceki: dugum, yon: h.yon, sira: h.sira, puan: 0, no: adaylar.length };
        if (s.kalan < eniyi.kalan) eniyi = { dugum: cocuk, kalan: s.kalan, derinlik };
        if (s.kalan === 0) return bitir();
        cocuk.puan = s.kalan * A.kalan + s.obek * A.obek + s.tekil * A.tekil + s.olu * A.olu + (s.cikmaz ? A.cikmaz : 0);
        cocuk.cikmaz = s.cikmaz;
        adaylar.push(cocuk);
      }
    }
    adaylar.sort((a, b) => a.puan - b.puan || a.no - b.no);
    if (secenek.erkenDur && adaylar.length && adaylar[0].cikmaz) break;
    isin = adaylar.length > genislik ? adaylar.slice(0, genislik) : adaylar;
  }
  return bitir();
}

// Tam arama: en çok "derinlik" fiskede tam temizlik var mı. En az fiske sayısını ya da null döner.
// Alt sınır budaması: her fiske en çok bir rengin taşlarını götürür.
export function tamArama(durum, derinlik, yonler = TUM_YONLER) {
  if (kalanTas(durum) === 0) return { fiske: 0, hamleler: [] };
  const renkSayisi = (d) => {
    const var_ = [0, 0, 0, 0, 0, 0, 0, 0];
    let n = 0;
    for (let i = 0; i < d.hucre.length; i++) { const v = d.hucre[i]; if (v >= 1 && v <= EN_COK_RENK && !var_[v]) { var_[v] = 1; n++; } }
    return n;
  };
  let katman = [{ durum: { ...durum, fiske: 99 }, onceki: null, yon: -1, sira: -1 }];
  const gorulen = new Set([anahtar(durum.hucre)]);
  for (let der = 1; der <= derinlik; der++) {
    const yeni = [];
    for (const dugum of katman) {
      for (const h of aramaHamleleri(dugum.durum, yonler)) {
        const k = anahtar(h.sonraki.hucre);
        if (gorulen.has(k)) continue;
        gorulen.add(k);
        const c = { durum: h.sonraki, onceki: dugum, yon: h.yon, sira: h.sira };
        if (kalanTas(h.sonraki) === 0) {
          const yol = [];
          for (let n = c; n.onceki; n = n.onceki) yol.push(hamleMetni(n.yon, n.sira));
          return { fiske: der, hamleler: yol.reverse() };
        }
        if (renkSayisi(h.sonraki) > derinlik - der) continue;
        yeni.push(c);
      }
    }
    katman = yeni;
  }
  return null;
}

// "Bir hamle göster": planlayan botun o andaki ilk hamlesi.
export function ipucu(durum) {
  const p = planla(durum, { genislik: 64 });
  return p.hamleler.length ? p.hamleler[0] : null;
}

export { bittiMi };
