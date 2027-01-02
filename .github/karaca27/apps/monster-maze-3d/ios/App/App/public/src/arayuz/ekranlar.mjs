// Ekran yönetimi: görünürlük, odak ve ekran içeriği.
// Görünmeyen her ekran inert olur, böylece klavye ve ekran okuyucu arkaya geçemez.
import { LEVELS } from '../kurallar/icerik.mjs';
import { HEDEF_SIRASI, hedefSayisi, sureHedefiSn } from '../kurallar/hedefler.mjs';
import { yildiz } from '../kurallar/kayit.mjs';
import { t, liste, sureMetni, hedefSureMetni } from '../metin/metin.mjs';

const EKRAN_ID = {
  karakter: 'karakterEkrani', menu: 'menuEkrani', bolumler: 'bolumEkrani', duraklat: 'duraklatEkrani', sonuc: 'sonucEkrani',
  bitti: 'bittiEkrani', zafer: 'zaferEkrani', ayar: 'ayarEkrani', nasil: 'nasilEkrani', grafik: 'grafikHatasi',
};
const HEDEF_IKONU = { kapi: 'ik-kapi', tas: 'ik-tas', sure: 'ik-saat' };
const SVG = 'http://www.w3.org/2000/svg';

function ikon(ad, sinif = 'ikon') {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', sinif);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', '#' + ad);
  svg.append(use);
  return svg;
}

function el(etiket, sinif, metin) {
  const e = document.createElement(etiket);
  if (sinif) e.className = sinif;
  if (metin !== undefined) e.textContent = metin;
  return e;
}

const temaRengi = (level) => '#' + level.color.accent.toString(16).padStart(6, '0');

export function ekranlarKur() {
  const oyunKatmani = document.getElementById('oyunKatmani');
  const yukleniyor = document.getElementById('yukleniyor');
  const duyuruEl = document.getElementById('duyuru');
  const bildirimEl = document.getElementById('bildirim');
  let bildirimSayaci = 0;

  function goster(ad, { odak = true, odakSecici } = {}) {
    for (const [anahtar, id] of Object.entries(EKRAN_ID)) {
      const e = document.getElementById(id);
      const acik = anahtar === ad;
      e.classList.toggle('gizli', !acik);
      e.toggleAttribute('inert', !acik);
    }
    const oyun = ad === 'oyun';
    // HUD duraklatma, sonuç ve can bitti ekranlarının arkasında görünür kalır ama etkisizdir.
    const hudGorunur = oyun || ad === 'duraklat' || ad === 'sonuc' || ad === 'bitti';
    oyunKatmani.classList.toggle('gizli', !hudGorunur);
    oyunKatmani.toggleAttribute('inert', !oyun);
    document.getElementById('hud').toggleAttribute('inert', !oyun);
    yukleniyor.classList.add('gizli');
    yukleniyor.setAttribute('inert', '');
    if (!odak) return;
    if (oyun) {
      // Oyunda odak duraklatma düğmesinde durur. Ok tuşları yine yürütür.
      document.getElementById('btnDuraklat').focus({ preventScroll: true });
      return;
    }
    const kok = document.getElementById(EKRAN_ID[ad]);
    const hedef = (odakSecici && kok.querySelector(odakSecici)) || kok.querySelector('[data-ilk-odak]:not([hidden])') || kok.querySelector('button:not([hidden])');
    if (hedef) hedef.focus({ preventScroll: true });
    kok.scrollTop = 0;
    if (hedef && (odakSecici || ad === 'karakter')) hedef.scrollIntoView({block:'nearest'});
  }

  function duyur(metin) {
    duyuruEl.textContent = '';
    // Aynı metin art arda gelirse de okunsun.
    requestAnimationFrame(() => { duyuruEl.textContent = metin; });
  }

  function bildir(metin, sure = 4000) {
    const sira = ++bildirimSayaci;
    bildirimEl.textContent = metin;
    bildirimEl.classList.remove('gizli');
    duyur(metin);
    setTimeout(() => { if (sira === bildirimSayaci) bildirimEl.classList.add('gizli'); }, sure);
  }

  function hedefIkonlari(hedefler) {
    const kap = el('span', 'bolum-karti__hedefler');
    for (const ad of HEDEF_SIRASI) {
      const var_ = !!hedefler[ad];
      const s = ikon(HEDEF_IKONU[ad] + (var_ ? '' : '-bos'), 'ikon' + (var_ ? ' kazanildi' : ''));
      kap.append(s);
    }
    return kap;
  }

  function bolumleriCiz(kayit, baslat, kilitliBasildi) {
    const izgara = document.getElementById('bolumIzgarasi');
    izgara.replaceChildren();
    LEVELS.forEach((level, i) => {
      const acik = i <= kayit.highestUnlocked;
      const kart = el('button', 'bolum-karti');
      kart.type = 'button';
      kart.dataset.bolum = String(i);
      kart.dataset.yildiz = String(yildiz(kayit, i));
      kart.setAttribute('aria-disabled', acik ? 'false' : 'true');
      kart.style.setProperty('--tema', temaRengi(level));

      const ust = el('span', 'bolum-karti__ust');
      ust.append(el('span', 'bolum-karti__no', String(i + 1)));
      ust.append(el('span', 'gorsel-gizli', '. '));
      if (!acik) ust.append(ikon('ik-kilit'));
      ust.append(el('span', 'bolum-karti__tema'));
      const ad = el('span', 'bolum-karti__ad');
      ad.append(el('span', 'etiket', t(`bolumAdi.${i}`)));
      kart.append(ust, ad);

      if (!acik) {
        kart.append(el('span', 'bolum-karti__bilgi', t('bolumler.kilitli', { n: i })));
        kart.addEventListener('click', () => kilitliBasildi(i));
      } else {
        const h = kayit.hedefler[i];
        kart.append(hedefIkonlari(h));
        kart.append(el('span', 'gorsel-gizli', t('bolumler.hedefOzeti', { n: hedefSayisi(h) })));
        if (kayit.completed[i]) {
          if (kayit.enIyiSure[i] !== null) kart.append(el('span', 'bolum-karti__bilgi', t('bolumler.enIyiSure', { sure: sureMetni(kayit.enIyiSure[i]) })));
          kart.append(el('span', 'bolum-karti__bilgi', t('bolumler.enIyiPuan', { puan: kayit.scores[i] })));
        } else {
          kart.append(el('span', 'bolum-karti__bilgi', t('bolumler.oynanmadi')));
        }
        kart.addEventListener('click', () => baslat(i));
      }
      izgara.append(kart);
    });
  }

  function sonucuCiz({ idx, sonuc, kayit, rekor, yeniHedefler }) {
    const level = LEVELS[idx];
    document.getElementById('sonucBolum').textContent = t('hud.bolum', { n: idx + 1, ad: t(`bolumAdi.${idx}`) });
    const ul = document.getElementById('sonucHedefler');
    ul.replaceChildren();
    for (const ad of HEDEF_SIRASI) {
      const buKosu = sonuc.hedefler[ad];
      const onceden = kayit.hedefler[idx][ad] && !yeniHedefler.includes(ad) && !buKosu;
      const li = el('li', 'hedef');
      li.dataset.hedef = ad;
      li.dataset.kazanildi = String(buKosu || onceden);
      li.append(ikon(HEDEF_IKONU[ad] + (buKosu || onceden ? '' : '-bos')));
      li.append(el('span', 'hedef__ad', t(`hedef.${ad}`, { sure: hedefSureMetni(sureHedefiSn(level)) })));
      li.append(el('span', 'hedef__durum', t(buKosu ? 'hedef.kazanildi' : onceden ? 'hedef.onceden' : 'hedef.kazanilmadi')));
      ul.append(li);
    }
    document.getElementById('sonucSure').textContent = sureMetni(sonuc.sureMs);
    document.getElementById('sonucEnIyiSure').textContent = sureMetni(kayit.enIyiSure[idx]);
    document.getElementById('sonucPuan').textContent = String(sonuc.puan);
    document.getElementById('sonucEnIyiPuan').textContent = String(kayit.scores[idx]);
    document.getElementById('sonucTas').textContent = `${sonuc.tas}/${sonuc.toplamTas}`;
    document.getElementById('sonucCan').textContent = `${sonuc.can}/${sonuc.azamiCan}`;
    document.querySelector('#sonucEkrani [data-rekor="sure"]').hidden = !rekor.sure;
    document.querySelector('#sonucEkrani [data-rekor="puan"]').hidden = !rekor.puan;
    document.getElementById('sonrakiMetni').textContent = t(idx === LEVELS.length - 1 ? 'sonuc.sonucuGor' : 'sonuc.sonraki');
  }

  function bittiCiz({ idx, neden }) {
    document.getElementById('bittiBolum').textContent = t('hud.bolum', { n: idx + 1, ad: t(`bolumAdi.${idx}`) });
    document.getElementById('bittiNeden').textContent = t(neden === 'lav' ? 'bitti.nedenLav' : 'bitti.nedenDuvar');
    document.getElementById('bittiIpucu').textContent = t(neden === 'lav' ? 'bitti.ipucuLav' : 'bitti.ipucuDuvar');
  }

  function zaferCiz(kayit) {
    const toplam = LEVELS.reduce((n, _, i) => n + yildiz(kayit, i), 0);
    document.getElementById('zaferYildiz').textContent = `${toplam} / ${LEVELS.length * 3}`;
    document.getElementById('zaferPuan').textContent = String(kayit.scores.reduce((a, b) => a + b, 0));
  }

  function ayarlariCiz(ayar, sistemAzHareket) {
    const anahtar = (id, acik, kilitli) => {
      const e = document.getElementById(id);
      e.setAttribute('aria-checked', acik ? 'true' : 'false');
      e.setAttribute('aria-disabled', kilitli ? 'true' : 'false');
      e.querySelector('.anahtar-metni').textContent = t(acik ? 'ayar.acik' : 'ayar.kapali');
    };
    anahtar('ayarSes', ayar.ses);
    anahtar('ayarTitresim', ayar.titresim);
    anahtar('ayarHareket', ayar.hareketAzalt || sistemAzHareket, sistemAzHareket);
    anahtar('ayarYon', ayar.yonDugmeleri);
    document.getElementById('ayarHareketAciklama').textContent = t(sistemAzHareket ? 'ayar.hareketSistem' : 'ayar.hareketAciklama');
  }

  function nasilCiz() {
    const ul = document.getElementById('nasilListe');
    ul.replaceChildren(...liste('nasil.maddeler').map((m) => el('li', '', m)));
  }

  function grafikCiz(destekYok) {
    document.getElementById('grafikAciklama').textContent = t(destekYok ? 'grafik.desteklenmiyor' : 'grafik.aciklama');
  }

  return { goster, duyur, bildir, bolumleriCiz, sonucuCiz, bittiCiz, zaferCiz, ayarlariCiz, nasilCiz, grafikCiz };
}
