// Çözücü bot. Gerçek kural motorunu kullanır, ayrı kural kopyası yoktur.
// Bot her adımı yeni basış olarak atar ve hiç duvara basmaz.
// Ölçüm ve test içindir. Oyun içinde çalışmaz.
import { LEVELS } from './icerik.mjs';
import { SABIT, YONLER, yeniDurum, kopya, bas, birak, ilerlet, duvarMi, hucreAnahtari } from './motor.mjs';

const YON_ADLARI = Object.keys(YONLER);

// Bir eylemi uygular ve oyuncu yeniden adım atabilir olana kadar saati ilerletir.
function uygula(d, eylem) {
  const y = kopya(d);
  if (eylem === 'bekle') {
    ilerlet(y, SABIT.ADIM_MS);
    return y;
  }
  bas(y, eylem);
  ilerlet(y, 0);
  birak(y, eylem);
  ilerlet(y, SABIT.ADIM_MS);
  let guvenlik = 0;
  while (y.kayma && !y.kazandi && !y.bitti && guvenlik++ < 200) ilerlet(y, SABIT.KAYMA_MS);
  // Kaymadan sonra adım vadesi dolsun.
  const kalan = y.sonAdim + SABIT.ADIM_MS - y.saat;
  if (kalan > 0 && !y.kazandi && !y.bitti) ilerlet(y, kalan);
  return y;
}

// Kapıdaysa bekleme süresini doldurur.
function kapidaBekle(d) {
  if (d.kapida === null) return d;
  const y = kopya(d);
  ilerlet(y, d.kapida + SABIT.KAPI_BEKLEME_MS - d.saat);
  return y;
}

const dugumAnahtari = (d) => {
  const faz = d.lavVar && SABIT.LAV_DONGUSU ? Math.round((d.saat % SABIT.LAV_PERIYOT_MS) / 14) : 0;
  return (hucreAnahtari(d.px, d.py) * 512) + faz;
};

// En kısa süreli yol. hedefMi(durum) doğru olunca durur.
// hasarsiz: can götüren geçişler budanır.
// hedef 'kapi' ise kapıda bekleme de süreye eklenir.
export function yolBul(bas0, hedef, { hasarsiz = true, azamiDugum = 400000 } = {}) {
  const hedefMi = hedef === 'kapi' ? (d) => d.kazandi : hedef;
  if (hedefMi(bas0)) return { durum: bas0, eylemler: [] };
  const gorulen = new Map();
  gorulen.set(dugumAnahtari(bas0), bas0.saat);
  // Basit öncelik kuyruğu: saat sırasına göre kovalar (14 ms çözünürlük).
  const kovalar = new Map();
  const ekle = (dugum) => {
    const b = Math.round(dugum.durum.saat / 14);
    if (!kovalar.has(b)) kovalar.set(b, []);
    kovalar.get(b).push(dugum);
  };
  ekle({ durum: bas0, once: null, eylem: null });
  let islenen = 0;
  while (kovalar.size && islenen < azamiDugum) {
    const b = Math.min(...kovalar.keys());
    const liste = kovalar.get(b);
    const dugum = liste.pop();
    if (!liste.length) kovalar.delete(b);
    islenen++;
    const d = dugum.durum;
    const eylemler = d.lavVar && SABIT.LAV_DONGUSU ? [...YON_ADLARI, 'bekle'] : YON_ADLARI;
    for (const e of eylemler) {
      if (e !== 'bekle') {
        const [dx, dy] = YONLER[e];
        if (duvarMi(d, d.px + dx, d.py + dy)) continue;
      }
      const y = uygula(d, e);
      if (y.bitti) continue;
      if (hasarsiz && y.hasarSayisi > d.hasarSayisi) continue;
      const yeni = { durum: y, once: dugum, eylem: e };
      const bekleyen = hedef === 'kapi' ? kapidaBekle(y) : y;
      if (hedefMi(bekleyen)) {
        const yol = [];
        for (let n = yeni; n.once; n = n.once) yol.push(n.eylem);
        return { durum: bekleyen, eylemler: yol.reverse() };
      }
      if (y.kazandi) continue;
      const k = dugumAnahtari(y);
      if (gorulen.has(k) && gorulen.get(k) <= y.saat) continue;
      gorulen.set(k, y.saat);
      ekle(yeni);
    }
  }
  return null;
}

// Kapıya sıfır hasarla en hızlı yol.
export function kapiyaHasarsiz(idx) {
  return yolBul(yeniDurum(idx), 'kapi', { hasarsiz: true });
}

// Bütün taşları toplayan açgözlü tur: her seferinde en çabuk ulaşılan taş, sonra kapı.
// Hasarsız yol yoksa hasarlı yola izin verir ve bunu sonuçta gösterir.
export function tasTuru(idx) {
  let d = yeniDurum(idx);
  const eylemler = [];
  let hasarliAdim = 0;
  const git = (hedefMi) => {
    if (hedefMi === 'kapi' && d.kapida !== null) {
      // Son taştan sonra zaten kapıdaysa yalnız bekler.
      const b = kapidaBekle(d);
      if (b.kazandi) { d = b; return true; }
    }
    let s = yolBul(d, hedefMi, { hasarsiz: true });
    if (!s) { s = yolBul(d, hedefMi, { hasarsiz: false }); hasarliAdim++; }
    if (!s) return false;
    d = s.durum; eylemler.push(...s.eylemler);
    return true;
  };
  while (d.tas < d.toplamTas) {
    const onceki = d.tas;
    if (!git((y) => y.tas > onceki && !y.kazandi)) return null;
  }
  if (!git('kapi')) return null;
  return { durum: d, eylemler, hasarliAdim };
}

// Keşif botu: haritayı bilmez. Yalnız gördüğü komşu hücreleri bilir.
// Derinlik öncelikli gezer, bütün yol hücrelerini dolaşmaz: kapıyı bulunca
// ve bütün taşları alınca kapıya döner. Sisli ve karanlık bölümde ilk deneme için kaba üst sınırdır.
export function kesifTuru(idx) {
  let d = yeniDurum(idx);
  const ziyaret = new Set([hucreAnahtari(d.px, d.py)]);
  const yigin = [];
  let kapiGoruldu = false;
  let adim = 0;
  const TERS = { yukari: 'asagi', asagi: 'yukari', sol: 'sag', sag: 'sol' };
  while (adim++ < 5000) {
    if (d.tas >= d.toplamTas && kapiGoruldu) break;
    if (d.kapida !== null && d.tas >= d.toplamTas) break;
    let gitti = false;
    for (const e of YON_ADLARI) {
      const [dx, dy] = YONLER[e];
      const c = d.px + dx, r = d.py + dy;
      if (duvarMi(d, c, r) || ziyaret.has(hucreAnahtari(c, r))) continue;
      if (c === d.exitC && r === d.exitR) kapiGoruldu = true;
      const onceC = d.px, onceR = d.py;
      const y = uygula(d, e);
      if (y.bitti) return { durum: y, tamam: false };
      d = y;
      ziyaret.add(hucreAnahtari(d.px, d.py));
      // Rüzgâr ya da buz başka yere taşıdıysa geri dönüş yolu bilinmez: yığını sıfırla.
      if (d.px === c && d.py === r) yigin.push(TERS[e]); else yigin.length = 0;
      void onceC; void onceR;
      gitti = true;
      break;
    }
    if (gitti) continue;
    if (!yigin.length) break;
    const geri = yigin.pop();
    const [dx, dy] = YONLER[geri];
    if (duvarMi(d, d.px + dx, d.py + dy)) { yigin.length = 0; continue; }
    d = uygula(d, geri);
    if (d.bitti) return { durum: d, tamam: false };
  }
  const son = yolBul(d, 'kapi', { hasarsiz: false });
  if (!son) return { durum: d, tamam: false };
  return { durum: son.durum, tamam: son.durum.tas >= son.durum.toplamTas };
}

export const bolumAdi = (idx) => LEVELS[idx].name;
