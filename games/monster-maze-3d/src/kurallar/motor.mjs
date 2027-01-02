// Oyun kuralları. Tarayıcıya, saate ve kare hızına bağlı değildir.
// Zaman yalnız ilerlet(d, dtMs) ile akar. Adımlar vadesi gelen anda işlenir,
// bu yüzden hücre başına süre 30, 60 ve 120 karede aynıdır.
//
// TEHLİKE KURAL TABLOSU (tek kaynak: hucreyeGir)
// Bir hücreye adımla, kayarak ya da rüzgârla girilir. Sıra her girişte aynıdır:
//   1. Taş varsa alınır.
//   2. Hücre kapıysa kapı beklemesi başlar. Oyuncu kapıda KAPI_BEKLEME_MS durursa bölüm biter.
//      Oyuncu beklemeden yürürse bölüm bitmez. Böylece kapının arkasındaki taşlara gidilir.
//      (Ölçüm: B5'te 3, B8'de 12 taş yalnız kapı hücresinden geçilerek alınır.)
//   3. Lav varsa ve lav sıcaksa 1 can gider (koruma süresi dışında).
//   4. Rüzgâr varsa oyuncu ok yönünde 1 hücre itilir. Duvara itilmez.
//      Oka karşı yürüyerek giren oyuncu itilmez. (Ölçüm: eski kuralda karşı rüzgâr
//      koridoru kapatıyordu, B7'de kapıya hiç ulaşılamıyordu.)
//      İtilen oyuncu girdiği hücrede 1, 2, 3 ve 5. maddeyi yaşar. Yeniden itilmez.
//   5. Buz varsa oyuncu geldiği yönde kayar. Kayma buz bitince ya da duvarda durur.
// Ek kurallar:
//   - Lav sabit döngüyle söner: sıcak, sönük, uyarı (sönük ama yanmak üzere).
//   - Sönük lavın üstünde beklerken lav yanarsa 1 can gider. Aynı yanma döneminde ikinci can gitmez.
//   - Kayarken duvara varmak ve rüzgârın duvara itmesi can götürmez.
//   - Duvar yalnız yeni basışta can götürür. Basılı tutulan yön duvarda durur.
import { LEVELS, bolumDuzeni } from './icerik.mjs';

export const SABIT = Object.freeze({
  ADIM_MS: 140,            // hücre başına yürüme süresi (özgün MOVE_CD)
  KAYMA_MS: 98,            // buzda hücre başına süre (özgün MOVE_CD * 0,7)
  TEKRAR_GECIKME_MS: 260,  // basılı tutmada ikinci adımdan önceki bekleme
  KORUMA_MS: 800,          // can gittikten sonraki koruma (özgün INV_TIME)
  LAV_DONGUSU: true,       // false olursa lav hep sıcaktır (özgün davranış)
  LAV_PERIYOT_MS: 3640,    // 26 adım
  LAV_SICAK_MS: 1680,      // 12 adım sıcak
  LAV_UYARI_MS: 560,       // sönük dönemin son 4 adımı uyarıdır
  KAPI_BEKLEME_MS: 560,    // kapıda bu kadar durunca bölüm biter. 0: girince biter (özgün davranış)
  RUZGAR_KARSIDAN_ITMEZ: true, // false: rüzgâr her girişte iter (özgün davranış)
});

export const YONLER = Object.freeze({
  yukari: [0, -1], asagi: [0, 1], sol: [-1, 0], sag: [1, 0],
});

const anahtar = (c, r) => c * 64 + r;

export function durumKur({ grid, gems, hazards, lives, idx = 0 }) {
  const rows = grid.length, cols = grid[0].length;
  const tehlike = new Map();
  let lavVar = false;
  for (const h of hazards) {
    const k = anahtar(h.c, h.r);
    const t = tehlike.get(k) || { lav: false, buz: false, ruzgar: null };
    if (h.type === 'lava') { t.lav = true; lavVar = true; }
    if (h.type === 'ice') t.buz = true;
    if (h.type === 'wind') t.ruzgar = [h.dx, h.dy];
    tehlike.set(k, t);
  }
  const taslar = new Map();
  gems.forEach(([c, r], i) => taslar.set(anahtar(c, r), i));
  return {
    idx, grid, cols, rows,
    exitC: cols - 2, exitR: rows - 2,
    px: 1, py: 1,
    yuz: [0, 1],
    can: lives, azamiCan: lives,
    tas: 0, toplamTas: gems.length,
    taslar,                       // anahtar -> taş sırası, alınan silinir
    tehlike, lavVar,
    gezilen: new Set([anahtar(1, 1)]),
    saat: 0,                      // bölüm saati, duraklamada akmaz
    baslangic: null,              // ilk adımın saati
    bitis: null,                  // kazanma ya da can bitme saati
    sureMs: 0,
    sonAdim: -1e9,
    korumaBitis: -1e9,
    sonYanma: -1,                 // işlenen son lav yanma dönemi
    kayma: null,                  // [dx, dy]
    tutulan: null,                // { yon, bas }
    kuyruk: null,                 // yeni basış, bir adımlık
    kapida: null,                 // kapıya giriş saati
    kazandi: false, bitti: false,
    sonHasar: null,               // 'duvar' | 'lav'
    hasarSayisi: 0, adimSayisi: 0,
  };
}

export function yeniDurum(idx) {
  const d = bolumDuzeni(idx);
  return durumKur({ grid: d.grid, gems: d.gems, hazards: d.hazards, lives: LEVELS[idx].lives, idx });
}

export function kopya(d) {
  return {
    ...d,
    yuz: d.yuz.slice(),
    taslar: new Map(d.taslar),
    gezilen: new Set(d.gezilen),
    kayma: d.kayma ? d.kayma.slice() : null,
    tutulan: d.tutulan ? { ...d.tutulan } : null,
  };
}

export const hucreAnahtari = anahtar;
export const duvarMi = (d, c, r) => c < 0 || r < 0 || c >= d.cols || r >= d.rows || d.grid[r][c] === 1;
export const aktifMi = (d) => !d.kazandi && !d.bitti;

// 'sicak' | 'sonuk' | 'uyari'
export function lavDurumu(d, saat = d.saat) {
  if (!SABIT.LAV_DONGUSU) return 'sicak';
  const f = ((saat % SABIT.LAV_PERIYOT_MS) + SABIT.LAV_PERIYOT_MS) % SABIT.LAV_PERIYOT_MS;
  if (f < SABIT.LAV_SICAK_MS) return 'sicak';
  if (f >= SABIT.LAV_PERIYOT_MS - SABIT.LAV_UYARI_MS) return 'uyari';
  return 'sonuk';
}

export function bas(d, yon) {
  if (!YONLER[yon] || !aktifMi(d)) return;
  d.tutulan = { yon, bas: d.saat };
  // Kayarken gelen basış kuyruğa girmez: kayma bitince istenmeyen adım atılmaz.
  if (!d.kayma) d.kuyruk = yon;
}

export function birak(d, yon) {
  if (d.tutulan && d.tutulan.yon === yon) d.tutulan = null;
}

export function hepsiniBirak(d) {
  d.tutulan = null;
  d.kuyruk = null;
}

function hasar(d, tur, olaylar) {
  if (d.saat < d.korumaBitis) return false;
  d.can -= 1;
  d.hasarSayisi += 1;
  d.korumaBitis = d.saat + SABIT.KORUMA_MS;
  d.sonHasar = tur;
  olaylar.push({ tur: 'hasar', neden: tur, kalan: d.can });
  if (d.can <= 0) {
    d.bitti = true;
    d.bitis = d.saat;
    d.tutulan = null; d.kuyruk = null; d.kayma = null;
    olaylar.push({ tur: 'bitti', neden: tur });
  }
  return true;
}

function kazan(d, olaylar) {
  d.kazandi = true;
  d.bitis = d.saat;
  d.kapida = null;
  d.tutulan = null; d.kuyruk = null; d.kayma = null;
  olaylar.push({ tur: 'kazandi' });
}

// Kural tablosunun tek uygulandığı yer.
function hucreyeGir(d, neden, dx, dy, olaylar) {
  const k = anahtar(d.px, d.py);
  d.gezilen.add(k);
  if (d.taslar.has(k)) {
    const sira = d.taslar.get(k);
    d.taslar.delete(k);
    d.tas += 1;
    olaylar.push({ tur: 'tas', c: d.px, r: d.py, sira, toplanan: d.tas });
  }
  if (d.px === d.exitC && d.py === d.exitR) {
    d.kayma = null;
    if (SABIT.KAPI_BEKLEME_MS <= 0) { kazan(d, olaylar); return; }
    d.kapida = d.saat;
    olaylar.push({ tur: 'kapida' });
    return;
  }
  const t = d.tehlike.get(k);
  if (!t) {
    if (neden === 'kayma') { d.kayma = null; }
    return;
  }
  if (t.lav && lavDurumu(d) === 'sicak') {
    hasar(d, 'lav', olaylar);
    if (d.bitti) return;
  }
  if (t.ruzgar && neden !== 'ruzgar') {
    const [wx, wy] = t.ruzgar;
    const karsidan = SABIT.RUZGAR_KARSIDAN_ITMEZ && dx === -wx && dy === -wy;
    if (!karsidan && !duvarMi(d, d.px + wx, d.py + wy)) {
      d.px += wx; d.py += wy;
      d.kayma = null;
      olaylar.push({ tur: 'ruzgar', dx: wx, dy: wy, c: d.px, r: d.py });
      hucreyeGir(d, 'ruzgar', wx, wy, olaylar);
      return;
    }
  }
  if (t.buz) {
    if (!d.kayma) olaylar.push({ tur: 'kayma', dx, dy });
    d.kayma = [dx, dy];
  } else if (neden === 'kayma') {
    d.kayma = null;
  }
}

function adimAt(d, yon, taze, olaylar) {
  const [dx, dy] = YONLER[yon];
  d.yuz = [dx, dy];
  if (duvarMi(d, d.px + dx, d.py + dy)) {
    if (taze) {
      const gitti = hasar(d, 'duvar', olaylar);
      olaylar.push({ tur: 'carpma', hasar: gitti });
    } else {
      // Basılı tutulan yön duvarda durur. Can gitmez.
      d.tutulan = null;
      olaylar.push({ tur: 'durdu' });
    }
    return;
  }
  if (d.baslangic === null) d.baslangic = d.saat;
  if (d.kapida !== null) { d.kapida = null; olaylar.push({ tur: 'kapidan-cikti' }); }
  d.px += dx; d.py += dy;
  d.sonAdim = d.saat;
  d.adimSayisi += 1;
  olaylar.push({ tur: 'adim', taze, c: d.px, r: d.py });
  hucreyeGir(d, 'adim', dx, dy, olaylar);
}

function kay(d, olaylar) {
  const [dx, dy] = d.kayma;
  if (duvarMi(d, d.px + dx, d.py + dy)) {
    d.kayma = null;
    olaylar.push({ tur: 'durdu' });
    return;
  }
  d.px += dx; d.py += dy;
  d.sonAdim = d.saat;
  olaylar.push({ tur: 'kayma-adim', c: d.px, r: d.py });
  hucreyeGir(d, 'kayma', dx, dy, olaylar);
}

// Sıradaki olayın vadesi. Yoksa Infinity.
function sonrakiVade(d) {
  let vade = Infinity, is = null;
  if (d.kayma) {
    vade = d.sonAdim + SABIT.KAYMA_MS; is = 'kay';
  } else if (d.kuyruk) {
    vade = Math.max(d.saat, d.sonAdim + SABIT.ADIM_MS); is = 'taze';
  } else if (d.tutulan) {
    vade = Math.max(d.tutulan.bas + SABIT.TEKRAR_GECIKME_MS, d.sonAdim + SABIT.ADIM_MS); is = 'tekrar';
  }
  if (d.kapida !== null) {
    const k = d.kapida + SABIT.KAPI_BEKLEME_MS;
    if (k <= vade) { vade = k; is = 'kazan'; }
  }
  if (d.lavVar && SABIT.LAV_DONGUSU) {
    const donem = Math.floor(d.saat / SABIT.LAV_PERIYOT_MS);
    const yanma = d.sonYanma < donem && d.saat % SABIT.LAV_PERIYOT_MS === 0
      ? d.saat
      : (donem + 1) * SABIT.LAV_PERIYOT_MS;
    if (yanma < vade) { vade = yanma; is = 'yanma'; }
  }
  return { vade, is };
}

function sureyiGuncelle(d) {
  if (d.baslangic === null) { d.sureMs = 0; return; }
  d.sureMs = Math.round((d.bitis ?? d.saat) - d.baslangic);
}

// Bölüm saatini dtMs kadar ilerletir. Olayları sırayla döndürür.
export function ilerlet(d, dtMs) {
  const olaylar = [];
  if (!aktifMi(d)) return olaylar;
  const hedef = d.saat + Math.max(0, dtMs);
  let guvenlik = 0;
  while (aktifMi(d) && guvenlik++ < 1000) {
    const { vade, is } = sonrakiVade(d);
    if (vade > hedef) break;
    if (vade > d.saat) d.saat = vade;
    if (is === 'kazan') kazan(d, olaylar);
    else if (is === 'kay') kay(d, olaylar);
    else if (is === 'taze') { const y = d.kuyruk; d.kuyruk = null; adimAt(d, y, true, olaylar); }
    else if (is === 'tekrar') adimAt(d, d.tutulan.yon, false, olaylar);
    else if (is === 'yanma') {
      d.sonYanma = Math.floor(d.saat / SABIT.LAV_PERIYOT_MS);
      olaylar.push({ tur: 'lav-yandi' });
      const t = d.tehlike.get(anahtar(d.px, d.py));
      if (t && t.lav) hasar(d, 'lav', olaylar);
    }
  }
  if (aktifMi(d)) d.saat = hedef;
  sureyiGuncelle(d);
  return olaylar;
}
