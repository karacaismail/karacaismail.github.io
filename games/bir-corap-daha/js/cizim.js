// Canvas 2D çizimi. Kuralı değiştirmez, yalnız durumu okur.
// Renk, yazı, saydamlık, çizgi ve işaret ölçüleri css/tokenlar.css içindeki tokenlardan gelir.
// Buradaki oranlar yalnız şekil verisidir: silüet noktaları ve dünya birimindeki bavul geometrisi.
// Çizim saati ve fizik sayacını bilmez. Hareketli her değer js/hareket.js içinden hazır gelir:
// g.gecis.kabuk ve g.gecis.vurgu (0..1, eğriden geçmiş), g.gecis.sarsintiFaz (0..1) ve g.esneme (eşya kimliği -> 0..1).
// Ekrana yazılan her metin js/metin.js içinden gelir.
import { BAVUL, ESYALAR, yariOlcu, siradaki, doluMu, kapanisKaresi, gerilim, catlamaEsigi, tasmaCizgisi } from './kural.js';
import { M } from './metin.js';
import { tokenOku } from './tokenlar.js';

const RENK_ADLARI = [
  'x-zemin', 'x-izgara', 'x-govde-ic', 'x-kabuk', 'x-siluet', 'x-cizgi', 'x-dolgu-yumusak', 'x-dolgu-orta',
  'x-dolgu-sert', 'x-uyari', 'x-tehlike', 'x-metin', 'x-metin-ikincil', 'x-fermuar', 'x-fermuar-kol',
  'x-kilavuz', 'x-olcer-iz', 'x-olcer-dolu', 'x-olcer-hayalet', 'x-sikisma', 'x-vurgu'
];

const DUNYA = { sol: -11, sag: 111, ust: -58, alt: 61 };
export const FERMUAR_BAS = -5;
export const FERMUAR_YOL = BAVUL.genislik + 10;
const OLCER_SINIRI = 1.25; // ölçerin gösterdiği en yüksek oran

export function cizimOlustur(canvas) {
  const ctx = canvas.getContext('2d');
  const renk = {};
  const olcu = {};
  const yaziBoy = {};
  const agirlik = {};
  const saydam = { tam: 1 };
  const kesik = {};
  let yazi = 'sans-serif';
  let sonTasiran = null;
  let sonKutular = [];
  let yer = { olcek: 2, ox: 0, oy: 0, gen: 0, yuk: 0, bolge: { left: 0, top: 0, width: 0, height: 0 } };

  function tokenlariOku() {
    const t = tokenOku();
    for (const ad of RENK_ADLARI) renk[ad] = t.metin(ad);
    olcu.rem = t.kokYazi;
    olcu.yaziEnAz = t.uzunluk('yazi-en-az');
    olcu.kil = t.sayi('x-cizgi-kil');
    olcu.ince = t.sayi('x-cizgi-ince');
    olcu.kalin = t.sayi('x-cizgi-kalin');
    olcu.seritUst = t.uzunluk('x-serit-ust');
    olcu.seritAlt = t.uzunluk('x-serit-alt');
    olcu.olcerBoy = t.uzunluk('x-olcer-boy');
    olcu.b1 = t.uzunluk('bosluk-1');
    olcu.b2 = t.uzunluk('bosluk-2');
    olcu.b3 = t.uzunluk('bosluk-3');
    olcu.b4 = t.uzunluk('bosluk-4');
    olcu.taramaAdim = t.sayi('x-tarama-adim');
    olcu.centikKisa = t.sayi('x-centik-kisa');
    olcu.centikUzun = t.sayi('x-centik-uzun');
    olcu.okBoy = t.sayi('x-ok-boy');
    olcu.isaretBoy = t.sayi('x-isaret-boy');
    olcu.kolEnAz = t.sayi('x-kol-en-az');
    olcu.kirilganEnAz = t.sayi('x-kirilgan-en-az');
    olcu.koseSert = t.sayi('x-kose-sert');
    olcu.esnemeOran = t.sayi('x-esneme-oran');
    olcu.kabukAciBas = t.sayi('x-kabuk-aci-bas');
    olcu.kabukAciSon = t.sayi('x-kabuk-aci-son');
    olcu.vurguKalinlik = t.sayi('x-vurgu-kalinlik');
    yaziBoy.kucuk = t.uzunluk('yazi-kucuk');
    yaziBoy.olcer = t.uzunluk('x-yazi-olcer');
    yaziBoy.govde = t.uzunluk('yazi-govde');
    agirlik.orta = t.sayi('agirlik-orta');
    agirlik.kalin = t.sayi('agirlik-kalin');
    for (const ad of ['soluk', 'bekleyen', 'ikinci', 'arka', 'etkin', 'vurgu', 'aralik']) saydam[ad] = t.sayi(`x-saydam-${ad}`);
    for (const ad of ['yumusak', 'gergin', 'dis', 'hayalet', 'kilavuz', 'sikisma']) kesik[ad] = t.dizi(`x-kesik-${ad}`);
    yazi = t.metin('yazi-ailesi') || 'sans-serif';
  }

  const yaziTipi = (boyAdi, agirlikAdi) => `${agirlik[agirlikAdi]} ${Math.max(olcu.yaziEnAz, yaziBoy[boyAdi])}px ${yazi}`;

  function yerlesim(bolge) {
    const oran = Math.min(window.devicePixelRatio || 1, 3);
    const gen = window.innerWidth;
    const yuk = window.innerHeight;
    if (canvas.width !== Math.round(gen * oran) || canvas.height !== Math.round(yuk * oran)) {
      canvas.width = Math.round(gen * oran);
      canvas.height = Math.round(yuk * oran);
    }
    ctx.setTransform(oran, 0, 0, oran, 0, 0);
    const dg = DUNYA.sag - DUNYA.sol;
    const dy = DUNYA.alt - DUNYA.ust;
    const kullanilir = Math.max(40, bolge.height - olcu.seritUst - olcu.seritAlt);
    const olcek = Math.max(0.5, Math.min(bolge.width / dg, kullanilir / dy));
    yer = {
      olcek,
      ox: bolge.left + (bolge.width - dg * olcek) / 2 - DUNYA.sol * olcek,
      oy: bolge.top + olcu.seritUst + (kullanilir - dy * olcek) / 2 - DUNYA.ust * olcek,
      gen,
      yuk,
      bolge: { left: bolge.left, top: bolge.top, width: bolge.width, height: bolge.height }
    };
  }

  const ex = (x) => yer.ox + x * yer.olcek;
  const ey = (y) => yer.oy + y * yer.olcek;
  const dunyadanEkrana = (x, y) => ({ x: ex(x), y: ey(y) });
  const ekrandanDunyaya = (px, py) => ({ x: (px - yer.ox) / yer.olcek, y: (py - yer.oy) / yer.olcek });

  function metin(yazilacak, x, y, boyAdi, agirlikAdi, renkAdi, hiza = 'left', enCok) {
    ctx.font = yaziTipi(boyAdi, agirlikAdi);
    ctx.fillStyle = renk[renkAdi];
    ctx.textAlign = hiza;
    ctx.textBaseline = 'middle';
    if (enCok) ctx.fillText(yazilacak, x, y, enCok);
    else ctx.fillText(yazilacak, x, y);
  }

  function yuvarlakKutu(x, y, w, h, r) {
    const k = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + k, y);
    ctx.arcTo(x + w, y, x + w, y + h, k);
    ctx.arcTo(x + w, y + h, x, y + h, k);
    ctx.arcTo(x, y + h, x, y, k);
    ctx.arcTo(x, y, x + w, y, k);
    ctx.closePath();
  }

  // ------------------------------------------------------------ eşya silüetleri

  function siluet(turId, cx, cy, hw, hh) {
    const X = (u) => cx + u * hw;
    const Y = (v) => cy + v * hh;
    const cizgi = (...n) => {
      ctx.beginPath();
      ctx.moveTo(X(n[0]), Y(n[1]));
      for (let i = 2; i < n.length; i += 2) ctx.lineTo(X(n[i]), Y(n[i + 1]));
      ctx.stroke();
    };
    const r = Math.min(hw, hh);
    if (turId === 'corap') {
      ctx.beginPath();
      ctx.moveTo(X(-0.75), Y(-0.75));
      ctx.lineTo(X(-0.15), Y(-0.75));
      ctx.lineTo(X(-0.15), Y(-0.05));
      ctx.quadraticCurveTo(X(0.85), Y(-0.05), X(0.85), Y(0.4));
      ctx.quadraticCurveTo(X(0.85), Y(0.75), X(0.5), Y(0.75));
      ctx.lineTo(X(-0.75), Y(0.75));
      ctx.closePath();
      ctx.stroke();
      cizgi(-0.75, -0.35, -0.15, -0.35);
    } else if (turId === 'kazak') {
      cizgi(-0.2, -1, 0, -0.45, 0.2, -1);
      cizgi(-0.62, -0.6, -0.62, 1);
      cizgi(0.62, -0.6, 0.62, 1);
      cizgi(-0.62, 0.7, 0.62, 0.7);
    } else if (turId === 'havlu') {
      cizgi(-0.85, -0.35, 0.85, -0.35);
      cizgi(-0.85, 0.35, 0.85, 0.35);
      cizgi(0.6, -0.35, 0.6, 0.35);
    } else if (turId === 'ordek') {
      ctx.beginPath();
      ctx.arc(X(0.2), Y(-0.3), r * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      cizgi(0.52, -0.4, 0.9, -0.28, 0.52, -0.14);
      ctx.beginPath();
      ctx.arc(X(0.28), Y(-0.38), Math.max(1.2, r * 0.06), 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(X(-0.25), Y(0.2), r * 0.4, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else if (turId === 'ayakkabi') {
      cizgi(-0.9, 0.6, 0.9, 0.6);
      ctx.beginPath();
      ctx.moveTo(X(-0.9), Y(0.6));
      ctx.lineTo(X(-0.9), Y(-0.65));
      ctx.lineTo(X(-0.3), Y(-0.65));
      ctx.quadraticCurveTo(X(0.1), Y(0), X(0.9), Y(0.1));
      ctx.lineTo(X(0.9), Y(0.6));
      ctx.stroke();
      cizgi(-0.2, -0.35, 0.05, -0.55);
      cizgi(0.0, -0.15, 0.25, -0.35);
      cizgi(0.2, 0.0, 0.45, -0.2);
    } else if (turId === 'sampuan') {
      cizgi(-0.5, -0.72, -0.5, -1);
      cizgi(0.5, -0.72, 0.5, -1);
      cizgi(-1, -0.72, 1, -0.72);
      ctx.strokeRect(X(-0.6), Y(-0.25), hw * 1.2, hh * 0.75);
    } else if (turId === 'gozluk') {
      yuvarlakKutu(X(-0.85), Y(-0.6), hw * 0.7, hh * 1.2, r * 0.5);
      ctx.stroke();
      yuvarlakKutu(X(0.15), Y(-0.6), hw * 0.7, hh * 1.2, r * 0.5);
      ctx.stroke();
      cizgi(-0.15, -0.1, 0.15, -0.1);
    } else if (turId === 'kupa') {
      ctx.beginPath();
      ctx.arc(X(-0.12), Y(0), r * 0.58, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(X(0.58), Y(0), r * 0.26, -0.6 * Math.PI, 0.6 * Math.PI);
      ctx.stroke();
    } else if (turId === 'kitap') {
      cizgi(-0.75, -1, -0.75, 1);
      cizgi(-0.75, 0.5, 0.92, 0.5);
      cizgi(-0.4, -0.25, 0.5, -0.25);
    } else if (turId === 'utu') {
      ctx.beginPath();
      ctx.moveTo(X(-0.85), Y(0.75));
      ctx.lineTo(X(0.9), Y(0.75));
      ctx.quadraticCurveTo(X(0.75), Y(0), X(0.3), Y(-0.05));
      ctx.lineTo(X(-0.85), Y(-0.05));
      ctx.closePath();
      ctx.stroke();
      cizgi(-0.65, -0.05, -0.65, -0.7, 0.25, -0.7, 0.35, -0.05);
      cizgi(-0.6, 0.4, 0.6, 0.4);
    }
  }

  function esyaCiz(turId, cx, cy, hw, hh, s = {}) {
    const t = ESYALAR[turId];
    const alfa = s.alfa ?? saydam.tam;
    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const yumusak = t.sertlik < 0.3;
    const sert = t.sertlik >= 0.7;
    // Sertlik hem dolgu tonuyla hem çizgi biçimiyle anlatılır.
    ctx.fillStyle = renk[yumusak ? 'x-dolgu-yumusak' : sert ? 'x-dolgu-sert' : 'x-dolgu-orta'];
    ctx.strokeStyle = renk['x-siluet'];
    ctx.lineWidth = sert ? olcu.kalin : olcu.ince;
    ctx.setLineDash(yumusak ? kesik.yumusak : []);
    if (t.sekil === 'daire') {
      ctx.beginPath();
      ctx.ellipse(cx, cy, hw, hh, 0, 0, Math.PI * 2);
    } else {
      yuvarlakKutu(cx - hw, cy - hh, hw * 2, hh * 2, yumusak ? Math.min(hw, hh) * 0.7 : sert ? olcu.koseSert : Math.min(hw, hh) * 0.35);
    }
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = renk['x-cizgi'];
    ctx.fillStyle = renk['x-cizgi'];
    ctx.lineWidth = olcu.ince;
    siluet(turId, cx, cy, hw, hh);

    if (t.kirilgan) {
      // Kırılgan işareti: köşede baklava. Risk varsa dolu ve ünlemli olur.
      const b = Math.max(olcu.kirilganEnAz, Math.min(hw, hh) * 0.42);
      const kx = cx + hw - b * 0.4;
      const ky = cy - hh + b * 0.4;
      ctx.beginPath();
      ctx.moveTo(kx, ky - b);
      ctx.lineTo(kx + b, ky);
      ctx.lineTo(kx, ky + b);
      ctx.lineTo(kx - b, ky);
      ctx.closePath();
      ctx.fillStyle = renk[s.catlak ? 'x-tehlike' : s.riskli ? 'x-uyari' : 'x-zemin'];
      ctx.strokeStyle = renk[s.catlak ? 'x-tehlike' : s.riskli ? 'x-uyari' : 'x-siluet'];
      ctx.lineWidth = olcu.ince;
      ctx.fill();
      ctx.stroke();
      if (s.riskli || s.catlak) {
        ctx.strokeStyle = renk['x-zemin'];
        ctx.lineWidth = olcu.ince * 1.3;
        ctx.beginPath();
        ctx.moveTo(kx, ky - b * 0.5);
        ctx.lineTo(kx, ky + b * 0.1);
        ctx.moveTo(kx, ky + b * 0.42);
        ctx.lineTo(kx, ky + b * 0.5);
        ctx.stroke();
      }
    }
    if (s.catlak) {
      ctx.strokeStyle = renk['x-tehlike'];
      ctx.lineWidth = olcu.kalin;
      ctx.beginPath();
      ctx.moveTo(cx - hw * 0.7, cy - hh * 0.5);
      ctx.lineTo(cx - hw * 0.2, cy + hh * 0.05);
      ctx.lineTo(cx, cy - hh * 0.3);
      ctx.lineTo(cx + hw * 0.3, cy + hh * 0.45);
      ctx.lineTo(cx + hw * 0.7, cy + hh * 0.1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ------------------------------------------------------------ bavul

  function duvarYolu(x, oran, yon, faz, sars) {
    // Gerilim arttıkça duvar dışa bombe yapar. Sınır aşılınca çizgi tırtıklanır.
    const bombe = Math.min(1.3, oran) * 3.2 * yon;
    const parca = 14;
    const H = BAVUL.derinlik;
    for (let i = 0; i <= parca; i++) {
      const t = i / parca;
      const y = t * (H - 5);
      let dx = Math.sin(t * Math.PI) * bombe;
      if (oran > 1) dx += (i % 2 ? 0.9 : -0.9) * yon;
      if (sars) dx += Math.sin(faz * Math.PI * 2 + i) * sars;
      if (i === 0) ctx.moveTo(ex(x + dx), ey(y));
      else ctx.lineTo(ex(x + dx), ey(y));
    }
  }

  function bavulCiz(oran, esik, faz, sars, vurgu) {
    const W = BAVUL.genislik;
    const H = BAVUL.derinlik;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    // iç boşluk
    ctx.fillStyle = renk['x-govde-ic'];
    ctx.fillRect(ex(0), ey(0), W * yer.olcek, H * yer.olcek);
    // tekerlekler ve bant
    ctx.strokeStyle = renk['x-kabuk'];
    ctx.lineWidth = olcu.ince;
    for (const tx of [14, W - 14]) {
      ctx.beginPath();
      ctx.arc(ex(tx), ey(H + 3.2), 1.8 * yer.olcek, 0, Math.PI * 2);
      ctx.stroke();
    }
    // kabuk
    ctx.strokeStyle = renk[oran > 1 ? 'x-tehlike' : oran >= esik ? 'x-uyari' : 'x-kabuk'];
    ctx.lineWidth = olcu.kalin;
    ctx.setLineDash(oran >= esik && oran <= 1 ? kesik.gergin : []);
    ctx.beginPath();
    duvarYolu(0, oran, -1, faz, sars);
    ctx.quadraticCurveTo(ex(0), ey(H), ex(5), ey(H));
    ctx.lineTo(ex(W - 5), ey(H));
    ctx.quadraticCurveTo(ex(W), ey(H), ex(W), ey(H - 5));
    ctx.stroke();
    ctx.beginPath();
    duvarYolu(W, oran, 1, faz, sars);
    ctx.stroke();
    if (vurgu > 0) {
      // Eşik geçildi: kabuk kısa süre parlar. Değer merkezi geçişten gelir.
      ctx.setLineDash([]);
      ctx.globalAlpha = saydam.vurgu * vurgu;
      ctx.strokeStyle = renk['x-vurgu'];
      ctx.lineWidth = olcu.vurguKalinlik;
      ctx.beginPath();
      duvarYolu(0, oran, -1, faz, 0);
      ctx.quadraticCurveTo(ex(0), ey(H), ex(5), ey(H));
      ctx.lineTo(ex(W - 5), ey(H));
      ctx.quadraticCurveTo(ex(W), ey(H), ex(W), ey(H - 5));
      ctx.stroke();
      ctx.beginPath();
      duvarYolu(W, oran, 1, faz, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Taşma çizgisi: bu çizgiyi aşan eşya kapanışta sıkışır ve gerilimi artırır.
  function sikismaCizgisiCiz(y) {
    ctx.save();
    ctx.strokeStyle = renk['x-sikisma'];
    ctx.lineWidth = olcu.ince;
    ctx.setLineDash(kesik.sikisma);
    ctx.beginPath();
    ctx.moveTo(ex(0), ey(y));
    ctx.lineTo(ex(BAVUL.genislik), ey(y));
    ctx.stroke();
    ctx.restore();
  }

  function patlakBavulCiz(ilerleme) {
    const W = BAVUL.genislik;
    const H = BAVUL.derinlik;
    const aci = olcu.kabukAciBas + ilerleme * (olcu.kabukAciSon - olcu.kabukAciBas);
    ctx.save();
    ctx.strokeStyle = renk['x-tehlike'];
    ctx.lineWidth = olcu.kalin;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const yon of [-1, 1]) {
      const kx = yon < 0 ? 0 : W;
      ctx.save();
      ctx.translate(ex(kx), ey(H));
      ctx.rotate(aci * yon);
      ctx.beginPath();
      ctx.moveTo(0, -H * yer.olcek);
      ctx.lineTo(0, -5 * yer.olcek);
      ctx.quadraticCurveTo(0, 0, -yon * 5 * yer.olcek, 0);
      ctx.lineTo(-yon * (W / 2 - 4) * yer.olcek, 0);
      ctx.stroke();
      ctx.restore();
    }
    // kopan fermuar dişleri
    ctx.strokeStyle = renk['x-fermuar'];
    ctx.lineWidth = olcu.ince;
    for (let i = 0; i < 9; i++) {
      const bx = 6 + i * 11;
      const by = -4 - ((i * 37) % 17) - ilerleme * (18 + ((i * 53) % 23));
      const d = (i % 2 ? 1 : -1) * (1.5 + ilerleme * 3);
      ctx.beginPath();
      ctx.moveTo(ex(bx + d), ey(by));
      ctx.lineTo(ex(bx + d + 2.4), ey(by + (i % 3) - 1));
      ctx.stroke();
    }
    ctx.restore();
  }

  const kolEni = () => Math.max(olcu.kolEnAz, 6 * yer.olcek);

  function fermuarCiz(f, etkin, kapakY, tutuluyor) {
    const W = BAVUL.genislik;
    const kolX = FERMUAR_BAS + f * FERMUAR_YOL;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // açık kısım: diş çizgisi. Yön okları kolun gideceği tarafı gösterir.
    ctx.strokeStyle = renk['x-fermuar'];
    ctx.globalAlpha = etkin ? saydam.etkin : saydam.soluk;
    ctx.lineWidth = olcu.ince;
    ctx.setLineDash(kesik.dis);
    ctx.beginPath();
    ctx.moveTo(ex(Math.max(0, kolX)), ey(0));
    ctx.lineTo(ex(W), ey(0));
    ctx.stroke();
    ctx.setLineDash([]);
    if (f > 0) {
      // kapanan kapak: kola kadar kapalı, sağa doğru açık
      ctx.globalAlpha = saydam.tam;
      ctx.lineWidth = olcu.kalin;
      ctx.beginPath();
      ctx.moveTo(ex(0), ey(0));
      ctx.lineTo(ex(Math.min(W, Math.max(0, kolX))), ey(0));
      if (kolX < W) ctx.lineTo(ex(W), ey(kapakY));
      ctx.stroke();
    } else if (etkin) {
      ctx.globalAlpha = saydam.etkin;
      ctx.lineWidth = olcu.ince;
      for (const ox of [8, 14]) {
        ctx.beginPath();
        ctx.moveTo(ex(kolX + ox), ey(-2.2));
        ctx.lineTo(ex(kolX + ox + 2.2), ey(0));
        ctx.lineTo(ex(kolX + ox), ey(2.2));
        ctx.stroke();
      }
    }
    // kol: rayın üstünde sürgü, altında sarkan halkalı tutamak
    const kw = kolEni();
    const px = ex(kolX);
    const py = ey(0);
    const kolGorunur = etkin || f > 0;
    ctx.globalAlpha = kolGorunur ? saydam.tam : saydam.soluk;
    ctx.fillStyle = renk[tutuluyor ? 'x-cizgi' : 'x-fermuar-kol'];
    ctx.strokeStyle = renk[tutuluyor ? 'x-cizgi' : 'x-fermuar-kol'];
    yuvarlakKutu(px - kw / 2, py - kw * 0.4, kw, kw * 0.8, kw * 0.2);
    ctx.fill();
    ctx.lineWidth = olcu.kalin;
    ctx.fillStyle = renk['x-zemin'];
    yuvarlakKutu(px - kw * 0.32, py + kw * 0.3, kw * 0.64, kw * 1.05, kw * 0.3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // ------------------------------------------------------------ ölçer

  function tarama(x, y, w, h, adim, capraz) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.beginPath();
    for (let i = -h; i < w + h; i += adim) {
      ctx.moveTo(x + i, y + h);
      ctx.lineTo(x + i + h, y);
      if (capraz) {
        ctx.moveTo(x + i, y);
        ctx.lineTo(x + i + h, y + h);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  const olcerUstu = () => Math.min(ey(DUNYA.alt), yer.bolge.top + yer.bolge.height - olcu.seritAlt) + olcu.b2;
  const seritUstu = () => olcerUstu() - olcu.centikUzun - olcu.kil;

  function olcerCiz(oran, esik, aralik, vurgu, tahmin) {
    const x0 = ex(0);
    const L = BAVUL.genislik * yer.olcek;
    const boy = olcu.olcerBoy;
    const y0 = olcerUstu();
    const sinirX = x0 + L / OLCER_SINIRI;
    const esikX = x0 + (L * esik) / OLCER_SINIRI;
    const doluL = (Math.min(oran, OLCER_SINIRI) / OLCER_SINIRI) * L;
    ctx.save();
    // Saçılan eşya ölçerin üstüne binmesin diye şerit zeminle kapatılır.
    ctx.fillStyle = renk['x-zemin'];
    ctx.fillRect(yer.bolge.left, seritUstu(), yer.bolge.width, yer.bolge.top + yer.bolge.height - seritUstu());
    ctx.fillStyle = renk['x-olcer-iz'];
    ctx.fillRect(x0, y0, L, boy);
    const durumRengi = oran > 1 ? 'x-tehlike' : oran >= esik ? 'x-uyari' : 'x-olcer-dolu';
    ctx.fillStyle = renk[durumRengi];
    ctx.fillRect(x0, y0, doluL, boy);
    // Desen: gergin bölgede çapraz tarama, sınır üstünde kafes.
    ctx.strokeStyle = renk['x-zemin'];
    ctx.lineWidth = olcu.ince;
    if (doluL > esikX - x0) tarama(esikX, y0, Math.min(doluL, sinirX - x0) - (esikX - x0), boy, olcu.taramaAdim, false);
    if (doluL > sinirX - x0) tarama(sinirX, y0, doluL - (sinirX - x0), boy, olcu.taramaAdim, true);
    // Sıradaki eşyanın katkısı aralıktır. Kesik kutu en az artışı gösterir.
    // Soluk uzantı en çok artışa kadar gider ve ucunda düz bir çizgi vardır.
    if (aralik && oran < OLCER_SINIRI) {
      const kalan = L - doluL;
      const azL = Math.min((aralik.enAz / OLCER_SINIRI) * L, kalan);
      const cokL = Math.min((aralik.enCok / OLCER_SINIRI) * L, kalan);
      ctx.strokeStyle = renk['x-olcer-hayalet'];
      ctx.setLineDash(kesik.hayalet);
      if (cokL > azL) {
        ctx.globalAlpha = saydam.aralik;
        ctx.strokeRect(x0 + doluL + azL, y0 + olcu.kil, cokL - azL, boy - olcu.kil - olcu.kil);
        ctx.globalAlpha = saydam.tam;
      }
      if (azL > 0) ctx.strokeRect(x0 + doluL, y0 + olcu.kil, azL, boy - olcu.kil - olcu.kil);
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x0 + doluL + cokL, y0 - olcu.centikKisa);
      ctx.lineTo(x0 + doluL + cokL, y0 + boy + olcu.centikKisa);
      ctx.stroke();
    }
    if (vurgu > 0) {
      // Eşik geçildi: ölçerin altında kısa süre bir çizgi parlar.
      ctx.globalAlpha = saydam.vurgu * vurgu;
      ctx.fillStyle = renk['x-vurgu'];
      ctx.fillRect(x0, y0 + boy, L, olcu.vurguKalinlik);
      ctx.globalAlpha = saydam.tam;
    }
    // Eşik çentikleri: çatlama eşiği kısa, patlama sınırı uzun ve kalın.
    ctx.strokeStyle = renk['x-metin'];
    ctx.lineWidth = olcu.ince;
    ctx.beginPath();
    ctx.moveTo(esikX, y0 - olcu.centikKisa);
    ctx.lineTo(esikX, y0 + boy + olcu.centikKisa);
    ctx.stroke();
    ctx.lineWidth = olcu.kalin;
    ctx.beginPath();
    ctx.moveTo(sinirX, y0 - olcu.centikUzun);
    ctx.lineTo(sinirX, y0 + boy + olcu.centikUzun);
    ctx.stroke();
    const sozcuk = M.gerilimSozu(oran > 1 ? 'tasiyor' : oran >= esik ? 'gergin' : 'rahat');
    metin(
      M.olcerYazi(Math.round(oran * 100), sozcuk) + (tahmin == null ? '' : M.ok(tahmin)),
      x0,
      y0 + boy + olcu.b4,
      'olcer',
      oran >= esik ? 'kalin' : 'orta',
      oran > 1 ? 'x-tehlike' : oran >= esik ? 'x-uyari' : 'x-metin',
      'left',
      L
    );
    ctx.restore();
  }

  // ------------------------------------------------------------ önizleme

  function onizlemeCiz(durum) {
    const b = yer.bolge;
    const kutu = olcu.seritUst - olcu.b3;
    const y = b.top + olcu.seritUst / 2;
    const iki = [siradaki(durum, 1), siradaki(durum, 2)].filter(Boolean);
    if (!iki.length) return;
    let x = b.left + b.width - olcu.b3;
    for (let i = iki.length - 1; i >= 0; i--) {
      const e = iki[i];
      const puanYazi = M.esyaPuani(e.puan);
      ctx.font = yaziTipi('kucuk', 'orta');
      const pw = ctx.measureText(puanYazi).width;
      metin(puanYazi, x, y, 'kucuk', 'orta', 'x-metin-ikincil', 'right');
      x -= pw + olcu.b1;
      const carpan = Math.min((kutu * 0.5) / (e.en / 2), (kutu * 0.5) / (e.boy / 2), 1.1 * yer.olcek);
      const hw = (e.en / 2) * carpan;
      const hh = (e.boy / 2) * carpan;
      const ilk = i === 0;
      esyaCiz(e.tur, x - hw, y, hw, hh, { alfa: ilk ? saydam.tam : saydam.ikinci });
      x -= hw * 2 + olcu.b3;
    }
    ctx.font = yaziTipi('kucuk', 'orta');
    if (x - ctx.measureText(M.siradaki).width > b.left + olcu.b2) {
      metin(M.siradaki, x, y, 'kucuk', 'orta', 'x-metin-ikincil', 'right');
    }
  }

  // Saçılan eşya oyun alanında kalır. Ekran kenarında kesilmez.
  // Mesaj kutusunun, sonuç panelinin ve ölçerin altına girmez. Uçup giderse kenarda durur.
  const sinirla = (v, alt, ust) => (ust < alt ? (alt + ust) / 2 : Math.max(alt, Math.min(ust, v)));
  function alanaSinirla(px, py, w, h, guvenliUst, ustPay) {
    const b = yer.bolge;
    const ustKenar = Math.max(b.top, guvenliUst ?? b.top) + olcu.b1;
    return {
      px: sinirla(px, b.left + w + olcu.b2, b.left + b.width - w - olcu.b2), // kırılgan işareti de kenarda kesilmez
      py: sinirla(py, ustKenar + ustPay + h, seritUstu() - olcu.b1 - h)
    };
  }

  // Taşıran eşya öbür eşyaların üstünde çizilir. Üstünde ünlemli tehlike üçgeni vardır.
  function tasiranCiz(t, guvenliUst) {
    const w = t.hw * yer.olcek;
    const h = t.hh * yer.olcek;
    const I = olcu.isaretBoy;
    const { px, py } = alanaSinirla(ex(t.cx), ey(t.cy), w, h, guvenliUst, I * 2);
    esyaCiz(t.b.tur, px, py, w, h, { riskli: t.b.riskli, catlak: t.b.catlak });
    sonKutular.push({ sol: px - w, sag: px + w, ust: py - h - I * 2, alt: py + h });
    const ty = py - h - I * 0.85;
    ctx.save();
    ctx.fillStyle = renk['x-tehlike'];
    ctx.beginPath();
    ctx.moveTo(px, ty - I);
    ctx.lineTo(px + I * 0.75, ty + I * 0.25);
    ctx.lineTo(px - I * 0.75, ty + I * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = renk['x-zemin'];
    ctx.lineWidth = olcu.ince;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, ty - I * 0.45);
    ctx.lineTo(px, ty - I * 0.1);
    ctx.moveTo(px, ty + I * 0.08);
    ctx.lineTo(px, ty + I * 0.1);
    ctx.stroke();
    ctx.restore();
    sonTasiran = {
      sol: px - w,
      sag: px + w,
      ust: ty - I,
      alt: py + h,
      isaret: { x: px - I * 0.35, y: ty + I * 0.08 } // üçgenin dolu kısmından bir nokta
    };
  }

  // ------------------------------------------------------------ ana çizim

  function ciz(g) {
    const d = g.durum;
    ctx.clearRect(0, 0, yer.gen, yer.yuk);
    ctx.fillStyle = renk['x-zemin'];
    ctx.fillRect(0, 0, yer.gen, yer.yuk);
    // röntgen bandı: seyrek yatay çizgiler
    ctx.strokeStyle = renk['x-izgara'];
    ctx.lineWidth = olcu.kil;
    ctx.beginPath();
    for (let y = DUNYA.ust; y <= DUNYA.alt; y += 8.5) {
      ctx.moveTo(yer.bolge.left, Math.round(ey(y)) + 0.5);
      ctx.lineTo(yer.bolge.left + yer.bolge.width, Math.round(ey(y)) + 0.5);
    }
    ctx.stroke();

    const oran = gerilim(d);
    const esik = catlamaEsigi(d);
    const vurgu = 1 - g.gecis.vurgu; // hareket azaltmada geçiş hemen biter, vurgu görünmez
    const patlama = d.evre === 'patladi' && g.sahne !== 'kapaniyor';
    const kapaniyor = g.fermuarF > 0 && !patlama;
    const kare = kapaniyor ? kapanisKaresi(d, g.fermuarF) : null;

    if (patlama) patlakBavulCiz(g.gecis.kabuk);
    else bavulCiz(oran, esik, g.gecis.sarsintiFaz, g.sarsinti, vurgu);

    sonTasiran = null;
    sonKutular = [];
    let tasiran = null;
    for (let i = 0; i < d.govdeler.length; i++) {
      const b = d.govdeler[i];
      let cx = b.x;
      let cy = b.y;
      let { hw, hh } = yariOlcu(b);
      if (kare) {
        const k = kare.govdeler[i];
        cy = k.y;
        hw = k.hw;
        hh = k.hh;
      } else if (g.esneme.has(b.id)) {
        // çarpma anında kısa ezilip yayılma. Değer merkezi geçişten gelir.
        const es = g.esneme.get(b.id) * olcu.esnemeOran;
        const alt = cy + hh;
        hw *= 1 + es;
        hh *= 1 - es;
        cy = alt - hh;
      }
      // Yük altında ezilen yumuşak eşya yana doğru hafifçe yayılır. Yalnız görseldir.
      hw *= 1 + b.ez * 0.12;
      if (patlama && d.sonuc && b.id === d.sonuc.tasiranId) {
        // Taşıran eşya en son ve en üstte çizilir.
        tasiran = { b, cx, cy, hw, hh };
        continue;
      }
      const w = hw * yer.olcek;
      const h = hh * yer.olcek;
      let px = ex(cx);
      let py = ey(cy);
      if (patlama) {
        ({ px, py } = alanaSinirla(px, py, w, h, g.guvenliUst, 0));
        sonKutular.push({ sol: px - w, sag: px + w, ust: py - h, alt: py + h });
      }
      esyaCiz(b.tur, px, py, w, h, { riskli: b.riskli, catlak: b.catlak, alfa: patlama ? saydam.arka : saydam.tam });
    }
    if (tasiran) tasiranCiz(tasiran, g.guvenliUst);

    if (!patlama && !kapaniyor && tasmaCizgisi(d) > 0) sikismaCizgisiCiz(tasmaCizgisi(d));

    if (!patlama) {
      // kapak çizgisinin üstünde kalan kısım sıkışacak: çizgi eşyaların üstünden geçer
      const etkin = g.sahne === 'oyun' && d.govdeler.length > 0;
      fermuarCiz(g.fermuarF, etkin || d.evre === 'kapandi', kare ? kare.kapakY : 0, g.tutulan === 'fermuar');
    }

    // eldeki eşya
    const el = siradaki(d);
    if (g.sahne === 'oyun' && el && !doluMu(d)) {
      const hw = el.en / 2;
      const hh = el.boy / 2;
      const cy = BAVUL.birakmaY;
      ctx.save();
      ctx.strokeStyle = renk['x-kilavuz'];
      ctx.lineWidth = olcu.ince;
      ctx.setLineDash(kesik.kilavuz);
      ctx.beginPath();
      ctx.moveTo(ex(g.nisanX - hw), ey(cy + hh + 1.5));
      ctx.lineTo(ex(g.nisanX - hw), ey(-1.5));
      ctx.moveTo(ex(g.nisanX + hw), ey(cy + hh + 1.5));
      ctx.lineTo(ex(g.nisanX + hw), ey(-1.5));
      ctx.stroke();
      ctx.restore();
      esyaCiz(el.tur, ex(g.nisanX), ey(cy), hw * yer.olcek, hh * yer.olcek, { alfa: d.evre === 'dusuyor' ? saydam.bekleyen : saydam.tam });
      // Puan etiketi eşyanın üstünde durur. Üstte yer yoksa yanına geçer.
      const ustY = ey(cy - hh) - olcu.b3;
      if (ustY - olcu.b2 >= yer.bolge.top + olcu.seritUst) {
        metin(M.esyaPuani(el.puan), ex(g.nisanX), ustY, 'govde', 'kalin', 'x-metin', 'center');
      } else {
        const sagda = g.nisanX < BAVUL.genislik / 2;
        const yanX = ex(g.nisanX + (sagda ? 1 : -1) * (hw + 3)) + (sagda ? 1 : -1) * olcu.b4;
        metin(M.esyaPuani(el.puan), yanX, ey(cy), 'govde', 'kalin', 'x-metin', sagda ? 'left' : 'right');
      }
      if (g.klavyeNisan || g.tutulan === 'esya') {
        // yön okları: eşya sağa sola gezdirilir
        ctx.save();
        ctx.strokeStyle = renk['x-cizgi'];
        ctx.lineWidth = olcu.kalin;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (const yon of [-1, 1]) {
          const ax = ex(g.nisanX + yon * (hw + 3));
          const ay = ey(cy);
          ctx.beginPath();
          ctx.moveTo(ax, ay - olcu.okBoy);
          ctx.lineTo(ax + yon * olcu.okBoy, ay);
          ctx.lineTo(ax, ay + olcu.okBoy);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    if (g.sahne === 'oyun' || g.sahne === 'kapaniyor') onizlemeCiz(d);
    olcerCiz(oran, esik, g.sahne === 'oyun' ? g.aralik : null, vurgu, g.tahmin);
  }

  function fermuarKolu(f = 0) {
    return dunyadanEkrana(FERMUAR_BAS + f * FERMUAR_YOL, 0);
  }

  // Bavulun, kapağın ve fermuar kolunun ekrandaki kutusu. Sonuç paneli bu kutuya girmez.
  function bavulKutusu() {
    const kw = kolEni();
    return {
      left: Math.min(ex(0), ex(FERMUAR_BAS) - kw / 2),
      right: Math.max(ex(BAVUL.genislik), ex(FERMUAR_BAS + FERMUAR_YOL) + kw / 2),
      top: ey(0) - kw * 0.4 - olcu.kalin,
      bottom: ey(BAVUL.derinlik)
    };
  }

  tokenlariOku();
  return {
    tokenlariOku,
    yerlesim,
    ciz,
    dunyadanEkrana,
    ekrandanDunyaya,
    fermuarKolu,
    bavulKutusu,
    tasiranKutusu: () => (sonTasiran ? { ...sonTasiran, isaret: { ...sonTasiran.isaret } } : null),
    // Patlamada çizilen bütün eşyaların ekran kutuları. Yalnız test ve hata ayıklama içindir.
    esyaKutulari: () => sonKutular.map((k) => ({ ...k })),
    olcek: () => yer.olcek
  };
}
