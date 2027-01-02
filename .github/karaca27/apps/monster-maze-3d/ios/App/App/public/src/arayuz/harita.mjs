// Küçük harita. Yalnız değişiklik olunca çizilir. Metin içermez.
// Tehlikeler biçimle ayrılır: lav üçgen, buz baklava, rüzgâr ok.
// Sisli ve karanlık bölümde yalnız gezilen hücreler görünür.
import { LEVELS } from '../kurallar/icerik.mjs';
import { hucreAnahtari, lavDurumu } from '../kurallar/motor.mjs';

const HUCRE = { EN_AZ: 3, EN_COK: 7, INCELEME: 24 };

export function haritaKur({ tuval, kutu, yonDugmeleri }) {
  const izler = new WeakMap();
  const anaBaglam = tuval.getContext('2d');
  let renk = null;
  let hucre = 5;
  let sonImza = '';
  const sayim = { isaret: { lava: 0, ice: 0, wind: 0 }, gorunenHucre: 0, gorunenTas: 0, sisli: false };

  const renkleriOku = () => {
    const s = getComputedStyle(document.documentElement);
    const al = (ad) => s.getPropertyValue(ad).trim();
    renk = {
      zemin: al('--harita-zemin'), yol: al('--harita-yol'), tas: al('--harita-tas'), kapi: al('--harita-kapi'),
      oyuncu: al('--harita-oyuncu'), lav: al('--harita-lav'), buz: al('--harita-buz'), ruzgar: al('--harita-ruzgar'),
    };
  };

  // Hücre boyu kalan yere göre seçilir: yön düğmeleriyle üst üste binmez.
  function boyutla(d) {
    if (!d) return;
    const kap = kutu.parentElement.getBoundingClientRect();
    const dugme = yonDugmeleri.getBoundingClientRect();
    const bosluk = parseFloat(getComputedStyle(kutu.parentElement).columnGap) || 12;
    const ic = parseFloat(getComputedStyle(kutu).paddingLeft) * 2 || 8;
    const genislik = kap.width - (dugme.width ? dugme.width + bosluk : 0) - ic;
    const yukseklik = window.innerHeight * 0.26 - ic;
    hucre = Math.max(HUCRE.EN_AZ, Math.min(HUCRE.EN_COK, Math.floor(Math.min(genislik / d.cols, yukseklik / d.rows))));
    const oran = Math.min(3, window.devicePixelRatio || 1);
    tuval.width = Math.round(d.cols * hucre * oran);
    tuval.height = Math.round(d.rows * hucre * oran);
    tuval.style.width = d.cols * hucre + 'px';
    tuval.style.height = d.rows * hucre + 'px';
    anaBaglam.setTransform(oran, 0, 0, oran, 0, 0);
    sonImza = '';
  }

  function ciz(d, zorla, hedef = null) {
    if (!d) return;
    if (!renk) renkleriOku();
    const lav = d.lavVar ? lavDurumu(d) : '';
    const imza = `${d.idx}|${d.px},${d.py}|${d.tas}|${d.gezilen.size}|${lav === 'sonuk' ? 0 : 1}|${hucre}`;
    if (!hedef && !zorla && imza === sonImza) return;
    if (!hedef) sonImza = imza;

    const s = hedef ? HUCRE.INCELEME : hucre;
    if (hedef) {
      hedef.width = d.cols * s;
      hedef.height = d.rows * s;
    }
    const c2 = hedef ? hedef.getContext('2d') : anaBaglam;
    const sisli = LEVELS[d.idx].hazards.includes('fog') || LEVELS[d.idx].hazards.includes('darkness');
    const gorunur = (c, r) => !sisli || d.gezilen.has(hucreAnahtari(c, r));
    sayim.isaret = { lava: 0, ice: 0, wind: 0 };
    sayim.gorunenHucre = 0; sayim.gorunenTas = 0; sayim.sisli = sisli;

    c2.fillStyle = renk.zemin;
    c2.fillRect(0, 0, d.cols * s, d.rows * s);
    c2.fillStyle = renk.yol;
    for (let r = 0; r < d.rows; r++) {
      for (let c = 0; c < d.cols; c++) {
        if (d.grid[r][c] === 1 || !gorunur(c, r)) continue;
        c2.fillRect(c * s, r * s, s, s);
        sayim.gorunenHucre++;
      }
    }

    for (const [k, t] of d.tehlike) {
      const c = Math.floor(k / 64), r = k % 64;
      if (!gorunur(c, r)) continue;
      const x = c * s, y = r * s, m = s / 2;
      if (t.buz) {
        c2.fillStyle = renk.buz;
        c2.beginPath(); c2.moveTo(x + m, y); c2.lineTo(x + s, y + m); c2.lineTo(x + m, y + s); c2.lineTo(x, y + m); c2.closePath(); c2.fill();
        sayim.isaret.ice++;
      }
      if (t.lav) {
        c2.beginPath(); c2.moveTo(x + m, y); c2.lineTo(x + s, y + s); c2.lineTo(x, y + s); c2.closePath();
        if (lav === 'sonuk') { c2.strokeStyle = renk.lav; c2.lineWidth = Math.max(1, s / 6); c2.stroke(); }
        else { c2.fillStyle = renk.lav; c2.fill(); }
        sayim.isaret.lava++;
      }
      if (t.ruzgar) {
        const [dx, dy] = t.ruzgar;
        c2.strokeStyle = renk.ruzgar; c2.lineWidth = Math.max(1, s / 5);
        c2.beginPath();
        c2.moveTo(x + m - dx * m * 0.8, y + m - dy * m * 0.8);
        c2.lineTo(x + m + dx * m * 0.8, y + m + dy * m * 0.8);
        c2.moveTo(x + m + dx * m * 0.8 - dy * m * 0.6 - dx * m * 0.6, y + m + dy * m * 0.8 - dx * m * 0.6 - dy * m * 0.6);
        c2.lineTo(x + m + dx * m * 0.8, y + m + dy * m * 0.8);
        c2.lineTo(x + m + dx * m * 0.8 + dy * m * 0.6 - dx * m * 0.6, y + m + dy * m * 0.8 + dx * m * 0.6 - dy * m * 0.6);
        c2.stroke();
        sayim.isaret.wind++;
      }
    }

    c2.fillStyle = renk.tas;
    for (const k of d.taslar.keys()) {
      const c = Math.floor(k / 64), r = k % 64;
      if (!gorunur(c, r)) continue;
      c2.beginPath(); c2.arc(c * s + s / 2, r * s + s / 2, s / 3, 0, Math.PI * 2); c2.fill();
      sayim.gorunenTas++;
    }

    if (gorunur(d.exitC, d.exitR)) {
      c2.strokeStyle = renk.kapi; c2.lineWidth = Math.max(1.5, s / 3.5);
      c2.beginPath(); c2.arc(d.exitC * s + s / 2, d.exitR * s + s / 2, s / 2, 0, Math.PI * 2); c2.stroke();
    }

    // A hollow diamond tracks the same step of the personal best. Respect the fog.
    if (!izler.has(d)) izler.set(d, window.KG?.get('monster-maze-3d').best['Bölüm ' + (d.idx + 1)]);
    const iz = izler.get(d);
    if (iz?.path?.length && iz.score > 0) {
      const i = Math.min(iz.path.length - 1, Math.round(d.adimSayisi * (iz.path.length - 1) / iz.score));
      const [x,y] = iz.path[i];
      const c = Math.round(x * (d.cols - 1)), r = Math.round(y * (d.rows - 1));
      if (gorunur(c,r) && (c !== d.px || r !== d.py)) {
        const a = (c + .5) * s, b = (r + .5) * s;
        c2.save(); c2.strokeStyle = renk.oyuncu; c2.lineWidth = Math.max(1,s/5);
        c2.beginPath(); c2.moveTo(a,b-s/2); c2.lineTo(a+s/2,b); c2.lineTo(a,b+s/2); c2.lineTo(a-s/2,b);
        c2.closePath(); c2.stroke(); c2.restore();
      }
    }
    c2.fillStyle = renk.oyuncu;
    c2.beginPath(); c2.arc(d.px * s + s / 2, d.py * s + s / 2, s * 0.7, 0, Math.PI * 2); c2.fill();
  }

  return { ciz, boyutla, sayim: () => ({ ...sayim, isaret: { ...sayim.isaret } }) };
}
