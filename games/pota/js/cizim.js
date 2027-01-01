// Tam ekran dokunsal Canvas 2D Pota sahnesi çizicisi (merkezi CSS tokenlarından beslenir, kök rem ölçeklidir)
import { ELEMENTLER, yaricapHesapla } from './simya.js';

export function sahneCiziciOlustur(canvas) {
  const ctx = canvas.getContext('2d');
  let genislik = 360;
  let yukseklik = 480;
  let olcek = 320;
  let merkezX = 180;
  let ustY = 20;
  let kokYaziPx = 16;
  let sonTabanYaziPx = 14;
  let palet = {};

  function tokenlariOku() {
    const stil = getComputedStyle(document.documentElement);
    kokYaziPx = parseFloat(stil.fontSize) || 16;
    sonTabanYaziPx = Math.max(14, Math.round(kokYaziPx * 0.875));
    const oku = (ad) => stil.getPropertyValue(ad).trim();
    palet = {
      metinBirincil: oku('--metin-birincil'),
      metinIkincil: oku('--metin-ikincil'),
      odakAcik: oku('--odak-acik'),
      vurguZumrut: oku('--vurgu-zumrut'),
      vurguUyari: oku('--vurgu-uyari'),
      vurguAltin: oku('--vurgu-altin'),
      hazneUst: oku('--pota-hazne-ust'),
      hazneOrta: oku('--pota-hazne-orta'),
      hazneAlt: oku('--pota-hazne-alt'),
      pirincAcik: oku('--pota-pirinc-acik'),
      pirincKiskac: oku('--pota-pirinc-kiskac'),
      pirincOrta: oku('--pota-pirinc-orta'),
      pirincKoyu: oku('--pota-pirinc-koyu'),
      ayak: oku('--pota-ayak'),
      muhurZemin: oku('--pota-muhur-zemin'),
      tasKontur: oku('--pota-tas-kontur'),
      tasAlt: oku('--pota-tas-alt'),
      metinAcik: oku('--pota-metin-acik'),
      golgeTas: oku('--pota-golge-tas'),
      golgeMuhur: oku('--pota-golge-muhur'),
      metinKontur: oku('--pota-metin-kontur'),
      parlama: oku('--pota-parlama'),
      kilavuz: oku('--pota-kilavuz'),
      ocakOdul: oku('--pota-ocak-odul'),
      ocakNormal: oku('--pota-ocak-normal'),
      ocakOrta: oku('--pota-ocak-orta'),
      ocakDis: oku('--pota-ocak-dis'),
      siviUst: oku('--pota-sivi-ust'),
      siviAlt: oku('--pota-sivi-alt'),
      tokenHaritasi: {
        '--el-kor': oku('--el-kor'),
        '--el-kor-vurgu': oku('--el-kor-vurgu'),
        '--el-civa': oku('--el-civa'),
        '--el-civa-vurgu': oku('--el-civa-vurgu'),
        '--el-demir': oku('--el-demir'),
        '--el-demir-vurgu': oku('--el-demir-vurgu'),
        '--el-miknatis': oku('--el-miknatis'),
        '--el-miknatis-vurgu': oku('--el-miknatis-vurgu'),
        '--el-katalizor': oku('--el-katalizor'),
        '--el-katalizor-vurgu': oku('--el-katalizor-vurgu'),
        '--muhur-can': oku('--muhur-can'),
        '--muhur-prizma': oku('--muhur-prizma'),
        '--muhur-koruk': oku('--muhur-koruk'),
        '--muhur-cekim': oku('--muhur-cekim'),
        '--muhur-altin': oku('--muhur-altin'),
        '--vurgu-altin': oku('--vurgu-altin')
      }
    };
  }

  function tokenRenk(anahtar) {
    return palet.tokenHaritasi?.[anahtar] || palet.vurguAltin;
  }

  function boyutGuncelle() {
    tokenlariOku();
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const r = canvas.getBoundingClientRect();
    genislik = Math.max(240, Math.round(r.width));
    yukseklik = Math.max(200, Math.round(r.height));
    if (canvas.width !== Math.round(genislik * dpr) || canvas.height !== Math.round(yukseklik * dpr)) {
      canvas.width = Math.round(genislik * dpr);
      canvas.height = Math.round(yukseklik * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    olcek = Math.min(genislik * 0.96, yukseklik * 0.93);
    merkezX = genislik * 0.5;
    ustY = (yukseklik - olcek) * 0.5;
  }

  function piksele(xNorm, yNorm) {
    return [merkezX + xNorm * olcek, ustY + yNorm * olcek];
  }

  function ekrandanNormX(clientX) {
    const r = canvas.getBoundingClientRect();
    const x = clientX - r.left;
    const norm = (x - merkezX) / (olcek || 300);
    return Math.max(-0.3, Math.min(0.3, norm));
  }

  function elementSekliCiz(tur, px, py, pr, vurguRenk) {
    ctx.save();
    ctx.strokeStyle = palet.tasKontur;
    ctx.fillStyle = vurguRenk;
    ctx.lineWidth = Math.max(1.8, pr * 0.11);
    ctx.lineJoin = 'round';
    const s = pr * 0.44;

    ctx.beginPath();
    if (tur === 'kor') {
      ctx.moveTo(px, py - s);
      ctx.lineTo(px + s * 0.92, py + s * 0.76);
      ctx.lineTo(px - s * 0.92, py + s * 0.76);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (tur === 'civa') {
      ctx.arc(px, py, s * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.fillStyle = palet.tasKontur;
      ctx.arc(px, py, s * 0.28, 0, Math.PI * 2);
      ctx.fill();
    } else if (tur === 'demir') {
      ctx.moveTo(px, py - s);
      ctx.lineTo(px + s * 0.88, py);
      ctx.lineTo(px, py + s);
      ctx.lineTo(px - s * 0.88, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (tur === 'miknatis') {
      for (let i = 0; i < 8; i++) {
        const aci = (i * Math.PI) / 4;
        const uz = i % 2 === 0 ? s * 1.05 : s * 0.38;
        const x = px + Math.cos(aci) * uz;
        const y = py + Math.sin(aci) * uz;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      for (let i = 0; i < 10; i++) {
        const aci = -Math.PI / 2 + (i * Math.PI) / 5;
        const uz = i % 2 === 0 ? s * 1.08 : s * 0.46;
        const x = px + Math.cos(aci) * uz;
        const y = py + Math.sin(aci) * uz;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function tasCiz(tur, seviye, xNorm, yNorm, yayOlcek = 1, hayalet = false, azaltilmisHareket = false) {
    const el = ELEMENTLER[tur] || ELEMENTLER.kor;
    const govdeRenk = tokenRenk(el.renkToken);
    const vurguRenk = tokenRenk(el.vurguToken);
    const [px, py] = piksele(xNorm, yNorm);
    const bazR = yaricapHesapla(seviye) * olcek;
    const etkinOlcek = azaltilmisHareket ? 1 : yayOlcek;
    const pr = Math.max(10, bazR * etkinOlcek);

    ctx.save();
    if (hayalet) ctx.globalAlpha = 0.85;

    ctx.beginPath();
    ctx.arc(px, py + pr * 0.12, pr, 0, Math.PI * 2);
    ctx.fillStyle = palet.golgeTas;
    ctx.fill();

    const grad = ctx.createRadialGradient(px - pr * 0.32, py - pr * 0.34, pr * 0.12, px, py, pr);
    grad.addColorStop(0, vurguRenk);
    grad.addColorStop(0.52, govdeRenk);
    grad.addColorStop(1, palet.tasAlt);

    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = Math.max(2, pr * 0.09);
    ctx.strokeStyle = vurguRenk;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px - pr * 0.18, py - pr * 0.2, pr * 0.56, Math.PI * 1.1, Math.PI * 1.72);
    ctx.strokeStyle = palet.parlama;
    ctx.lineWidth = Math.max(1.6, pr * 0.08);
    ctx.lineCap = 'round';
    ctx.stroke();

    elementSekliCiz(tur, px, py - pr * 0.06, pr, vurguRenk);

    if (seviye >= 2) {
      const yaziBoyu = Math.max(sonTabanYaziPx, Math.round(pr * 0.48));
      ctx.font = `700 ${yaziBoyu}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = palet.tasKontur;
      ctx.fillText(String(seviye), px + pr * 0.52, py + pr * 0.52);
      ctx.fillStyle = palet.metinAcik;
      ctx.fillText(String(seviye), px + pr * 0.5, py + pr * 0.5);
    }

    ctx.restore();
  }

  function ciz(oyun, azaltilmisHareket = false) {
    boyutGuncelle();
    ctx.clearRect(0, 0, genislik, yukseklik);

    const sarsX = !azaltilmisHareket && oyun.sarsmaSarsinti > 0 ? Math.sin(performance.now() * 0.07) * 6 * oyun.sarsmaSarsinti : 0;
    const sarsY = !azaltilmisHareket && oyun.sarsmaSarsinti > 0 ? Math.cos(performance.now() * 0.09) * 4 * oyun.sarsmaSarsinti : 0;

    ctx.save();
    ctx.translate(sarsX, sarsY);

    const [potaX, potaY] = piksele(0, oyun.potaMerkezY);
    const potaR = oyun.potaYaricap * olcek;
    const basAcisi = Math.PI * 1.15;
    const bitAcisi = Math.PI * 1.85;
    const solKenarX = potaX + Math.cos(basAcisi) * potaR;
    const kenarY = potaY + Math.sin(basAcisi) * potaR;
    const sagKenarX = potaX + Math.cos(bitAcisi) * potaR;

    const ocakIsima = ctx.createRadialGradient(
      potaX,
      potaY + potaR * 0.85,
      potaR * 0.08,
      potaX,
      potaY + potaR * 0.35,
      potaR * 1.25
    );
    ocakIsima.addColorStop(0, oyun.kip?.tur === 'odul' ? palet.ocakOdul : palet.ocakNormal);
    ocakIsima.addColorStop(0.55, palet.ocakOrta);
    ocakIsima.addColorStop(1, palet.ocakDis);
    ctx.fillStyle = ocakIsima;
    ctx.fillRect(0, 0, genislik, yukseklik);

    ctx.fillStyle = palet.ayak;
    for (const yon of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(potaX + yon * potaR * 0.52, potaY + potaR * 0.93, potaR * 0.13, potaR * 0.07, yon * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = palet.pirincOrta;
    ctx.lineWidth = Math.max(4, olcek * 0.015);
    for (const yon of [-1, 1]) {
      const kx = potaX + yon * potaR * 0.96;
      const ky = potaY - potaR * 0.18;
      ctx.beginPath();
      ctx.arc(kx, ky, potaR * 0.13, 0, Math.PI * 2);
      ctx.stroke();
    }

    const hazneGrad = ctx.createRadialGradient(potaX, potaY - potaR * 0.22, potaR * 0.12, potaX, potaY + potaR * 0.22, potaR);
    hazneGrad.addColorStop(0, palet.hazneUst);
    hazneGrad.addColorStop(0.74, palet.hazneOrta);
    hazneGrad.addColorStop(1, palet.hazneAlt);

    ctx.beginPath();
    ctx.arc(potaX, potaY, potaR, basAcisi, bitAcisi, true);
    ctx.quadraticCurveTo(sagKenarX + potaR * 0.06, kenarY - potaR * 0.1, sagKenarX + potaR * 0.08, kenarY - potaR * 0.15);
    ctx.lineTo(solKenarX - potaR * 0.08, kenarY - potaR * 0.15);
    ctx.quadraticCurveTo(solKenarX - potaR * 0.06, kenarY - potaR * 0.1, solKenarX, kenarY);
    ctx.closePath();
    ctx.fillStyle = hazneGrad;
    ctx.fill();
    ctx.strokeStyle = palet.pirincKoyu;
    ctx.lineWidth = Math.max(6, olcek * 0.022);
    ctx.stroke();

    const doluluk = Math.min(1, Math.max(0.08, (oyun.oz - oyun.oncekiHedef) / Math.max(1, oyun.hedefOz - oyun.oncekiHedef)));
    ctx.save();
    ctx.beginPath();
    ctx.arc(potaX, potaY, potaR - 4, 0, Math.PI * 2);
    ctx.clip();
    const siviSeviyeY = potaY + potaR - potaR * 1.35 * doluluk;
    const siviGrad = ctx.createLinearGradient(0, siviSeviyeY, 0, potaY + potaR);
    siviGrad.addColorStop(0, palet.siviUst);
    siviGrad.addColorStop(1, palet.siviAlt);
    ctx.fillStyle = siviGrad;
    ctx.fillRect(potaX - potaR, siviSeviyeY, potaR * 2, potaR * 2);
    ctx.restore();

    const dudakY = kenarY - potaR * 0.15;
    ctx.beginPath();
    ctx.moveTo(solKenarX - potaR * 0.11, dudakY);
    ctx.lineTo(sagKenarX + potaR * 0.11, dudakY);
    ctx.strokeStyle = palet.pirincAcik;
    ctx.lineWidth = Math.max(6, olcek * 0.02);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Nişangâh görünürlüğü Bırak düğmesi etkinliğiyle birebir senkronize
    const birakilabilir = oyun.durum === 'oyun' && oyun.torba.length > 0 && oyun.atisBekleme <= 0 && oyun.oz < oyun.hedefOz;
    if (birakilabilir) {
      const eldeki = oyun.torba[0];
      const [nx, ny] = piksele(oyun.nisanX, oyun.agizY);

      if (oyun.nisanIptal) {
        ctx.save();
        ctx.font = `700 ${sonTabanYaziPx}px Outfit, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillStyle = palet.vurguUyari;
        ctx.fillText('Atış İptal', nx, ny - 14);
        ctx.restore();
      } else {
        ctx.fillStyle = palet.kilavuz;
        for (let k = 1; k <= 5; k++) {
          const izY = ny + k * olcek * 0.068;
          ctx.beginPath();
          ctx.arc(nx, izY, Math.max(2, olcek * 0.007 * (1.1 - k * 0.14)), 0, Math.PI * 2);
          ctx.fill();
        }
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

      tasCiz(eldeki.tur, eldeki.seviye, oyun.nisanX, oyun.agizY, 1, oyun.nisanIptal, azaltilmisHareket);
      ctx.restore();

      if (oyun.torba.length > 1) {
        const sonraki = oyun.torba[1];
        tasCiz(sonraki.tur, sonraki.seviye, 0.37, 0.15, 0.62, true, azaltilmisHareket);
      }
    }

    for (const muhur of oyun.muhurler) {
      const [mx, my] = piksele(muhur.xNorm, muhur.yNorm);
      const nabiz = azaltilmisHareket ? 1 : 1 + muhur.vurgu * 0.28;
      const mr = muhur.r * olcek * nabiz;
      const muhurRenk = tokenRenk(muhur.renkToken);

      ctx.beginPath();
      ctx.arc(mx, my, mr + 3, 0, Math.PI * 2);
      ctx.fillStyle = palet.golgeMuhur;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fillStyle = palet.muhurZemin;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = muhurRenk;
      ctx.stroke();

      ctx.font = `700 ${Math.max(sonTabanYaziPx, Math.round(mr * 0.95))}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = palet.metinBirincil;
      ctx.fillText(muhur.sembol, mx, my + 0.5);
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
      tasCiz(tas.tur, tas.seviye, tas.x, tas.y, tas.olcek || 1, false, azaltilmisHareket);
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

    const ucanYaziPx = Math.max(15, Math.round(kokYaziPx * 0.94));
    for (const m of oyun.ucanMetinler) {
      const [ux, uy] = piksele(m.x, m.y);
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, m.omur));
      ctx.font = `700 ${ucanYaziPx}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = palet.metinKontur;
      ctx.strokeText(m.metin, ux, uy);
      ctx.fillStyle = palet.odakAcik;
      ctx.fillText(m.metin, ux, uy);
      ctx.restore();
    }

    if (oyun.ocakKivilcimi > 0) {
      ctx.save();
      ctx.font = `700 ${sonTabanYaziPx}px Outfit, sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = palet.vurguZumrut;
      ctx.fillText(`Kıvılcım: ${oyun.ocakKivilcimi}`, genislik - 12, yukseklik - 10);
      ctx.restore();
    }

    ctx.restore();
  }

  return {
    ciz,
    ekrandanNormX,
    tabanYaziPx: () => sonTabanYaziPx
  };
}
