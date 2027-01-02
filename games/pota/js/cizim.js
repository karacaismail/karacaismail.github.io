// Tam ekran dokunsal Canvas 2D Pota sahnesi çizicisi.
// Renk ve ölçüler merkezi CSS tokenlarından gelir. Token ve boyut yalnız yeniden boyutlanmada ve
// tema değişiminde okunur (her karede değil). Taşlar bir kez çizilip önbellekten basılır.
import { ELEMENTLER, yaricapHesapla, AGIZ_CIZGI_Y } from './simya.js';
import { MUHUR_SIMGE_YOLU } from './simgeler.js';
import { metin, ondalik } from './metinler.js';

const TOKEN_ADLARI = {
  metinBirincil: '--metin-birincil',
  odakAcik: '--odak-acik',
  vurguUyari: '--vurgu-uyari',
  vurguAltin: '--vurgu-altin',
  hazneUst: '--pota-hazne-ust',
  hazneOrta: '--pota-hazne-orta',
  hazneAlt: '--pota-hazne-alt',
  pirincAcik: '--pota-pirinc-acik',
  pirincKiskac: '--pota-pirinc-kiskac',
  pirincOrta: '--pota-pirinc-orta',
  pirincKoyu: '--pota-pirinc-koyu',
  ayak: '--pota-ayak',
  muhurZemin: '--pota-muhur-zemin',
  tasKontur: '--pota-tas-kontur',
  tasAlt: '--pota-tas-alt',
  metinAcik: '--pota-metin-acik',
  golgeTas: '--pota-golge-tas',
  golgeMuhur: '--pota-golge-muhur',
  metinKontur: '--pota-metin-kontur',
  parlama: '--pota-parlama',
  kilavuz: '--pota-kilavuz',
  ocakOdul: '--pota-ocak-odul',
  ocakNormal: '--pota-ocak-normal',
  ocakSinav: '--pota-ocak-sinav',
  ocakOrta: '--pota-ocak-orta',
  ocakDis: '--pota-ocak-dis',
  siviUst: '--pota-sivi-ust',
  siviAlt: '--pota-sivi-alt',
  siviSinavUst: '--pota-sivi-sinav-ust',
  siviSinavAlt: '--pota-sivi-sinav-alt'
};

const HARITA_TOKENLARI = [
  '--el-kor',
  '--el-kor-vurgu',
  '--el-civa',
  '--el-civa-vurgu',
  '--el-demir',
  '--el-demir-vurgu',
  '--el-miknatis',
  '--el-miknatis-vurgu',
  '--el-katalizor',
  '--el-katalizor-vurgu',
  '--muhur-can',
  '--muhur-prizma',
  '--muhur-koruk',
  '--muhur-cekim',
  '--muhur-altin',
  '--vurgu-altin'
];

export function sahneCiziciOlustur(canvas) {
  const ctx = canvas.getContext('2d');
  let genislik = 360;
  let yukseklik = 480;
  let olcek = 320;
  let merkezX = 180;
  let ustY = 20;
  let dpr = 1;
  let kokYaziPx = 16;
  let sonTabanYaziPx = 14;
  let yaziAilesi = 'Outfit, sans-serif';
  let palet = {};
  let tokenHaritasi = {};
  let kirli = true;
  let arkaKatman = null;
  let arkaKip = '';
  const tasOnbellek = new Map();
  const simgeYollari = {};
  const sayac = { tokenOkuma: 0, boyutOkuma: 0, tasCizim: 0, kare: 0 };

  function kirlet() {
    kirli = true;
  }

  // Yeniden boyutlanma, kök yazı boyutu ve tema değişimi dinleyicileri. Her karede ölçüm yapılmaz.
  if (typeof ResizeObserver !== 'undefined') {
    const gozlemci = new ResizeObserver(kirlet);
    gozlemci.observe(canvas);
    // 1rem genişliğindeki görünmez ölçü çubuğu: metin büyütme (kök yazı boyutu) değişimini yakalar.
    const cubuk = document.createElement('div');
    cubuk.className = 'rem-olcer';
    cubuk.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cubuk);
    gozlemci.observe(cubuk);
  }
  addEventListener('resize', kirlet);
  for (const sorgu of ['(forced-colors: active)', '(prefers-contrast: more)', '(prefers-color-scheme: dark)']) {
    matchMedia(sorgu).addEventListener?.('change', kirlet);
  }
  document.fonts?.ready?.then(kirlet);

  function tokenlariOku() {
    sayac.tokenOkuma += 1;
    const stil = getComputedStyle(document.documentElement);
    kokYaziPx = parseFloat(stil.fontSize) || 16;
    sonTabanYaziPx = Math.max(14, Math.round(kokYaziPx * 0.875));
    yaziAilesi = stil.getPropertyValue('--yazi-ailesi').trim() || 'Outfit, sans-serif';
    palet = {};
    for (const [ad, token] of Object.entries(TOKEN_ADLARI)) palet[ad] = stil.getPropertyValue(token).trim();
    tokenHaritasi = {};
    for (const token of HARITA_TOKENLARI) tokenHaritasi[token] = stil.getPropertyValue(token).trim();
  }

  function tokenRenk(anahtar) {
    return tokenHaritasi[anahtar] || palet.vurguAltin;
  }

  function yenile() {
    kirli = false;
    tokenlariOku();
    sayac.boyutOkuma += 1;
    dpr = Math.min(2.5, window.devicePixelRatio || 1);
    genislik = Math.max(240, Math.round(canvas.clientWidth));
    yukseklik = Math.max(200, Math.round(canvas.clientHeight));
    if (canvas.width !== Math.round(genislik * dpr) || canvas.height !== Math.round(yukseklik * dpr)) {
      canvas.width = Math.round(genislik * dpr);
      canvas.height = Math.round(yukseklik * dpr);
    }
    olcek = Math.min(genislik * 0.96, yukseklik * 0.93);
    merkezX = genislik * 0.5;
    ustY = (yukseklik - olcek) * 0.5;
    tasOnbellek.clear();
    arkaKatman = null;
  }

  function piksele(xNorm, yNorm) {
    return [merkezX + xNorm * olcek, ustY + yNorm * olcek];
  }

  // İşaretçinin sahne içi x konumunu (offsetX) normalleştirilmiş nişana çevirir. Yerleşim ölçümü yapmaz.
  function ekrandanNormX(sahneX) {
    const norm = (sahneX - merkezX) / (olcek || 300);
    return Math.max(-0.3, Math.min(0.3, norm));
  }

  function sahneIcindeMi(sahneX, sahneY) {
    return sahneX >= 0 && sahneX <= genislik && sahneY >= 0 && sahneY <= yukseklik;
  }

  function yazi(px, agirlik = 700) {
    return `${agirlik} ${Math.max(14, Math.round(px))}px ${yaziAilesi}`;
  }

  function elementSekliCiz(c, tur, px, py, pr, vurguRenk) {
    c.save();
    c.strokeStyle = palet.tasKontur;
    c.fillStyle = vurguRenk;
    c.lineWidth = Math.max(1.8, pr * 0.11);
    c.lineJoin = 'round';
    const s = pr * 0.44;

    c.beginPath();
    if (tur === 'kor') {
      c.moveTo(px, py - s);
      c.lineTo(px + s * 0.92, py + s * 0.76);
      c.lineTo(px - s * 0.92, py + s * 0.76);
      c.closePath();
      c.fill();
      c.stroke();
    } else if (tur === 'civa') {
      c.arc(px, py, s * 0.72, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.beginPath();
      c.fillStyle = palet.tasKontur;
      c.arc(px, py, s * 0.28, 0, Math.PI * 2);
      c.fill();
    } else if (tur === 'demir') {
      c.moveTo(px, py - s);
      c.lineTo(px + s * 0.88, py);
      c.lineTo(px, py + s);
      c.lineTo(px - s * 0.88, py);
      c.closePath();
      c.fill();
      c.stroke();
    } else {
      const kol = tur === 'miknatis' ? 8 : 10;
      const bas = tur === 'miknatis' ? 0 : -Math.PI / 2;
      const uzun = tur === 'miknatis' ? 1.05 : 1.08;
      const kisa = tur === 'miknatis' ? 0.38 : 0.46;
      for (let i = 0; i < kol; i++) {
        const aci = bas + (i * Math.PI * 2) / kol;
        const uz = i % 2 === 0 ? s * uzun : s * kisa;
        const x = px + Math.cos(aci) * uz;
        const y = py + Math.sin(aci) * uz;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.restore();
  }

  // Taşı önbelleğe bir kez çizer. Anahtar: tür, seviye ve piksel yarıçapı.
  function tasGorseli(tur, seviye) {
    const pr = Math.max(10, yaricapHesapla(seviye) * olcek);
    const anahtar = `${tur}:${seviye}:${Math.round(pr * 2)}`;
    let kayit = tasOnbellek.get(anahtar);
    if (kayit) return kayit;

    sayac.tasCizim += 1;
    const pay = Math.ceil(pr * 0.3) + 3;
    const kenar = Math.ceil((pr + pay) * 2);
    const tuval = document.createElement('canvas');
    tuval.width = Math.ceil(kenar * dpr);
    tuval.height = Math.ceil(kenar * dpr);
    const c = tuval.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const px = kenar / 2;
    const py = kenar / 2;
    const el = ELEMENTLER[tur] || ELEMENTLER.kor;
    const govdeRenk = tokenRenk(el.renkToken);
    const vurguRenk = tokenRenk(el.vurguToken);

    c.beginPath();
    c.arc(px, py + pr * 0.12, pr, 0, Math.PI * 2);
    c.fillStyle = palet.golgeTas;
    c.fill();

    const grad = c.createRadialGradient(px - pr * 0.32, py - pr * 0.34, pr * 0.12, px, py, pr);
    grad.addColorStop(0, vurguRenk);
    grad.addColorStop(0.52, govdeRenk);
    grad.addColorStop(1, palet.tasAlt);
    c.beginPath();
    c.arc(px, py, pr, 0, Math.PI * 2);
    c.fillStyle = grad;
    c.fill();
    c.lineWidth = Math.max(2, pr * 0.09);
    c.strokeStyle = vurguRenk;
    c.stroke();

    c.beginPath();
    c.arc(px - pr * 0.18, py - pr * 0.2, pr * 0.56, Math.PI * 1.1, Math.PI * 1.72);
    c.strokeStyle = palet.parlama;
    c.lineWidth = Math.max(1.6, pr * 0.08);
    c.lineCap = 'round';
    c.stroke();

    elementSekliCiz(c, tur, px, py - pr * 0.06, pr, vurguRenk);

    if (seviye >= 2) {
      // Seviye rakamı en az 14 piksel. Koyu zeminli küçük rozet içinde okunur.
      const yaziBoyu = Math.max(sonTabanYaziPx, Math.round(pr * 0.48));
      const rx = px + pr * 0.52;
      const ry = py + pr * 0.52;
      c.beginPath();
      c.arc(rx, ry, yaziBoyu * 0.62, 0, Math.PI * 2);
      c.fillStyle = palet.tasKontur;
      c.fill();
      c.font = yazi(yaziBoyu);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = palet.metinAcik;
      c.fillText(String(seviye), rx, ry + 1);
    }

    kayit = { tuval, kenar, pr };
    tasOnbellek.set(anahtar, kayit);
    return kayit;
  }

  function tasCiz(tur, seviye, xNorm, yNorm, yayOlcek = 1, saydamlik = 1) {
    const g = tasGorseli(tur, seviye);
    const [px, py] = piksele(xNorm, yNorm);
    const boy = g.kenar * yayOlcek;
    if (saydamlik < 1) {
      ctx.save();
      ctx.globalAlpha = saydamlik;
      ctx.drawImage(g.tuval, px - boy / 2, py - boy / 2, boy, boy);
      ctx.restore();
    } else {
      ctx.drawImage(g.tuval, px - boy / 2, py - boy / 2, boy, boy);
    }
  }

  // Pota gövdesi, ayaklar ve ocak ışıması bir kez çizilir. Dalga türü değişince yenilenir.
  function arkaKatmanHazirla(oyun) {
    const kipTur = oyun.kip?.tur || 'normal';
    if (arkaKatman && arkaKip === kipTur) return;
    arkaKip = kipTur;
    arkaKatman = document.createElement('canvas');
    arkaKatman.width = canvas.width;
    arkaKatman.height = canvas.height;
    const c = arkaKatman.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);

    const [potaX, potaY] = piksele(0, oyun.potaMerkezY);
    const potaR = oyun.potaYaricap * olcek;
    const basAcisi = Math.PI * 1.15;
    const bitAcisi = Math.PI * 1.85;
    const solKenarX = potaX + Math.cos(basAcisi) * potaR;
    const kenarY = potaY + Math.sin(basAcisi) * potaR;
    const sagKenarX = potaX + Math.cos(bitAcisi) * potaR;

    const ocakIsima = c.createRadialGradient(potaX, potaY + potaR * 0.85, potaR * 0.08, potaX, potaY + potaR * 0.35, potaR * 1.25);
    ocakIsima.addColorStop(0, kipTur === 'odul' ? palet.ocakOdul : kipTur === 'sinav' ? palet.ocakSinav : palet.ocakNormal);
    ocakIsima.addColorStop(0.55, palet.ocakOrta);
    ocakIsima.addColorStop(1, palet.ocakDis);
    c.fillStyle = ocakIsima;
    c.fillRect(0, 0, genislik, yukseklik);

    c.fillStyle = palet.ayak;
    for (const yon of [-1, 1]) {
      c.beginPath();
      c.ellipse(potaX + yon * potaR * 0.52, potaY + potaR * 0.93, potaR * 0.13, potaR * 0.07, yon * 0.35, 0, Math.PI * 2);
      c.fill();
    }

    c.strokeStyle = palet.pirincOrta;
    c.lineWidth = Math.max(4, olcek * 0.015);
    for (const yon of [-1, 1]) {
      c.beginPath();
      c.arc(potaX + yon * potaR * 0.96, potaY - potaR * 0.18, potaR * 0.13, 0, Math.PI * 2);
      c.stroke();
    }

    const hazneGrad = c.createRadialGradient(potaX, potaY - potaR * 0.22, potaR * 0.12, potaX, potaY + potaR * 0.22, potaR);
    hazneGrad.addColorStop(0, palet.hazneUst);
    hazneGrad.addColorStop(0.74, palet.hazneOrta);
    hazneGrad.addColorStop(1, palet.hazneAlt);

    c.beginPath();
    c.arc(potaX, potaY, potaR, basAcisi, bitAcisi, true);
    c.quadraticCurveTo(sagKenarX + potaR * 0.06, kenarY - potaR * 0.1, sagKenarX + potaR * 0.08, kenarY - potaR * 0.15);
    c.lineTo(solKenarX - potaR * 0.08, kenarY - potaR * 0.15);
    c.quadraticCurveTo(solKenarX - potaR * 0.06, kenarY - potaR * 0.1, solKenarX, kenarY);
    c.closePath();
    c.fillStyle = hazneGrad;
    c.fill();
    c.strokeStyle = palet.pirincKoyu;
    c.lineWidth = Math.max(6, olcek * 0.022);
    c.stroke();
  }

  function muhurCiz(muhur, azaltilmisHareket, hedefte) {
    const [mx, my] = piksele(muhur.xNorm, muhur.yNorm);
    const nabiz = azaltilmisHareket ? 1 : 1 + muhur.vurgu * 0.22;
    const mr = Math.max(9, muhur.r * olcek * nabiz);
    const muhurRenk = tokenRenk(muhur.renkToken);

    ctx.beginPath();
    ctx.arc(mx, my, mr + 3, 0, Math.PI * 2);
    ctx.fillStyle = palet.golgeMuhur;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fillStyle = palet.muhurZemin;
    ctx.fill();
    ctx.lineWidth = hedefte ? 4.5 : 3;
    ctx.strokeStyle = muhurRenk;
    ctx.stroke();

    // Mühür simgesi yol verisinden çizilir (emoji yazı tipi kullanılmaz).
    let yol = simgeYollari[muhur.kod];
    if (yol === undefined) {
      yol = MUHUR_SIMGE_YOLU[muhur.kod] && typeof Path2D !== 'undefined' ? new Path2D(MUHUR_SIMGE_YOLU[muhur.kod]) : null;
      simgeYollari[muhur.kod] = yol;
    }
    if (yol) {
      const k = (mr * 1.3) / 24;
      ctx.save();
      ctx.translate(mx - 12 * k, my - 12 * k);
      ctx.scale(k, k);
      ctx.fillStyle = palet.metinBirincil;
      ctx.fill(yol, 'evenodd');
      ctx.restore();
    }

    if (hedefte) {
      // Önizlemenin çarpacağı mühür: kesikli dış halka. Yalnız renge dayanmaz, biçim de değişir.
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(mx, my, mr + 8, 0, Math.PI * 2);
      ctx.strokeStyle = palet.odakAcik;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
  }

  function onizlemeCiz(onizleme, oyun) {
    const noktalar = onizleme.noktalar;
    ctx.save();
    ctx.fillStyle = palet.kilavuz;
    const adet = noktalar.length;
    for (let i = 1; i < adet; i++) {
      const [px, py] = piksele(noktalar[i].x, noktalar[i].y);
      const son = i === adet - 1;
      ctx.beginPath();
      ctx.arc(px, py, son ? Math.max(4, olcek * 0.012) : Math.max(2.2, olcek * 0.007), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    if (onizleme.esTasId) {
      const es = oyun.taslar.find((t) => t.id === onizleme.esTasId);
      if (es) {
        const [ex, ey] = piksele(es.x, es.y);
        ctx.save();
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.arc(ex, ey, es.r * olcek + 6, 0, Math.PI * 2);
        ctx.strokeStyle = palet.odakAcik;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function ciz(oyun, azaltilmisHareket = false, onizleme = null) {
    if (kirli) yenile();
    sayac.kare += 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, genislik, yukseklik);
    arkaKatmanHazirla(oyun);

    const sarsiliyor = !azaltilmisHareket && oyun.sarsmaSarsinti > 0;
    const simdi = sarsiliyor ? performance.now() : 0;
    const sarsX = sarsiliyor ? Math.sin(simdi * 0.07) * 6 * oyun.sarsmaSarsinti : 0;
    const sarsY = sarsiliyor ? Math.cos(simdi * 0.09) * 4 * oyun.sarsmaSarsinti : 0;

    ctx.save();
    ctx.translate(sarsX, sarsY);
    ctx.drawImage(arkaKatman, 0, 0, genislik, yukseklik);

    const [potaX, potaY] = piksele(0, oyun.potaMerkezY);
    const potaR = oyun.potaYaricap * olcek;
    const kipTur = oyun.kip?.tur || 'normal';

    const doluluk = Math.min(1, Math.max(0.08, (oyun.oz - oyun.oncekiHedef) / Math.max(1, oyun.hedefOz - oyun.oncekiHedef)));
    ctx.save();
    ctx.beginPath();
    ctx.arc(potaX, potaY, potaR - 4, 0, Math.PI * 2);
    ctx.clip();
    const siviSeviyeY = potaY + potaR - potaR * 1.35 * doluluk;
    const siviGrad = ctx.createLinearGradient(0, siviSeviyeY, 0, potaY + potaR);
    siviGrad.addColorStop(0, kipTur === 'sinav' ? palet.siviSinavUst : palet.siviUst);
    siviGrad.addColorStop(1, kipTur === 'sinav' ? palet.siviSinavAlt : palet.siviAlt);
    ctx.fillStyle = siviGrad;
    ctx.fillRect(potaX - potaR, siviSeviyeY, potaR * 2, potaR * 2);
    ctx.restore();

    // Pota ağzı (dudak) çizgisi: taşma sınırı
    const [, agizPy] = piksele(0, AGIZ_CIZGI_Y);
    const dudakYari = potaR * 0.97;
    ctx.beginPath();
    ctx.moveTo(potaX - dudakYari, agizPy);
    ctx.lineTo(potaX + dudakYari, agizPy);
    ctx.strokeStyle = palet.pirincAcik;
    ctx.lineWidth = Math.max(6, olcek * 0.02);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Nişangâh görünürlüğü Bırak düğmesi etkinliğiyle aynıdır
    const birakilabilir = oyun.durum === 'oyun' && oyun.torba.length > 0 && oyun.atisBekleme <= 0 && oyun.oz < oyun.hedefOz;
    const hedefMuhurId = birakilabilir && !oyun.nisanIptal && onizleme ? onizleme.ilkMuhurId : null;

    for (const muhur of oyun.muhurler) {
      muhurCiz(muhur, azaltilmisHareket, muhur.id === hedefMuhurId);
    }

    if (!azaltilmisHareket) {
      for (const h of oyun.halkalar) {
        const [hx, hy] = piksele(h.x, h.y);
        ctx.save();
        ctx.globalAlpha = Math.max(0, h.omur * 0.75);
        ctx.beginPath();
        ctx.arc(hx, hy, h.r * olcek, 0, Math.PI * 2);
        ctx.strokeStyle = tokenRenk(h.renkToken);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const tas of oyun.taslar) {
      tasCiz(tas.tur, tas.seviye, tas.x, tas.y, azaltilmisHareket ? 1 : tas.olcek || 1);
    }

    if (birakilabilir) {
      const eldeki = oyun.torba[0];
      const [nx, ny] = piksele(oyun.nisanX, oyun.agizY);

      if (oyun.nisanIptal) {
        ctx.save();
        ctx.font = yazi(sonTabanYaziPx);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.lineWidth = 4;
        ctx.strokeStyle = palet.metinKontur;
        const iptalY = ny + yaricapHesapla(eldeki.seviye) * olcek + 8;
        ctx.strokeText(metin('sahne.iptal'), nx, iptalY);
        ctx.fillStyle = palet.vurguUyari;
        ctx.fillText(metin('sahne.iptal'), nx, iptalY);
        ctx.restore();
      } else if (onizleme && onizleme.noktalar.length > 1) {
        onizlemeCiz(onizleme, oyun);
      }

      ctx.save();
      if (oyun.nisanIptal) ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.moveTo(nx - 16, ny - 22);
      ctx.quadraticCurveTo(nx - 20, ny - 6, nx - 10, ny - 2);
      ctx.moveTo(nx + 16, ny - 22);
      ctx.quadraticCurveTo(nx + 20, ny - 6, nx + 10, ny - 2);
      ctx.strokeStyle = palet.pirincKiskac;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();

      tasCiz(eldeki.tur, eldeki.seviye, oyun.nisanX, oyun.agizY, 1, oyun.nisanIptal ? 0.4 : 1);

      if (oyun.torba.length > 1) {
        const sonraki = oyun.torba[1];
        // Sıradaki taş sahnenin sağ üst köşesinde küçük durur, nişan alanıyla çakışmaz.
        const kucuk = 0.62;
        const sr = Math.max(10, yaricapHesapla(sonraki.seviye) * olcek) * kucuk;
        const sx = (genislik - sr - 10 - merkezX) / olcek;
        const sy = (sr + 10 - ustY) / olcek;
        tasCiz(sonraki.tur, sonraki.seviye, sx, sy, kucuk, 0.85);
      }
    }

    if (oyun.durum === 'kayip' && oyun.yakinCift) {
      const [a, b] = oyun.yakinCift;
      const [ax, ay] = piksele(a.x, a.y);
      const [bx, by] = piksele(b.x, b.y);
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.strokeStyle = palet.odakAcik;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.setLineDash([]);
      for (const [cx, cy, cr] of [
        [ax, ay, a.r * olcek + 5],
        [bx, by, b.r * olcek + 5]
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, cr, 0, Math.PI * 2);
        ctx.strokeStyle = palet.odakAcik;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    if (oyun.ucanMetinler.length > 0) {
      const ucanYaziPx = Math.max(15, Math.round(kokYaziPx * 0.94));
      ctx.save();
      ctx.font = yazi(ucanYaziPx);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = palet.metinKontur;
      ctx.fillStyle = palet.odakAcik;
      for (const m of oyun.ucanMetinler) {
        if (!m.yazi) {
          if (m.carpan > 1.15) m.yazi = metin('ucan.ozCarpan', { oz: m.oz, carpan: ondalik(m.carpan) });
          else if (ELEMENTLER[m.etiket]) m.yazi = metin('ucan.ozEtiket', { oz: m.oz, etiket: ELEMENTLER[m.etiket].sembol });
          else if (m.etiket) m.yazi = metin('ucan.ozEtiket', { oz: m.oz, etiket: metin(`muhur.${m.etiket}.kisa`) });
          else m.yazi = metin('ucan.oz', { oz: m.oz });
        }
        // Hareket azaltma açıkken uçan metin yerinde durur, yalnız solar.
        const [ux, uy] = piksele(m.x, azaltilmisHareket ? m.y - (m.vy * (1 - m.omur)) / 1.15 : m.y);
        if (!m.yarim) m.yarim = ctx.measureText(m.yazi).width / 2 + 4;
        const yarim = m.yarim;
        const sinirliX = Math.max(yarim, Math.min(genislik - yarim, ux));
        ctx.globalAlpha = Math.max(0, Math.min(1, m.omur * 1.6));
        ctx.strokeText(m.yazi, sinirliX, uy);
        ctx.fillText(m.yazi, sinirliX, uy);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  return {
    ciz,
    ekrandanNormX,
    sahneIcindeMi,
    kirlet,
    sayac: () => ({ ...sayac, onbellekTas: tasOnbellek.size }),
    tabanYaziPx: () => {
      if (kirli) yenile();
      return sonTabanYaziPx;
    }
  };
}
