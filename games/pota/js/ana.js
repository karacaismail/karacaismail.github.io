import { dalgaGelisiminiKaydet } from '../diller/gelisim-tr.mjs';
// Pota sahnesi: etkileşim, işaretçi iptali, güvenli yerel kayıt, öğretici ve yardımcı teknoloji bildirimleri.
// Ekran metinleri js/metinler.js içindedir. Giriş, sunucu, reklam ve izleme yoktur.
import './klavye.js';
import {
  ELEMENTLER,
  AYAR,
  YILDIZ_KURALLARI,
  oyunOlustur,
  tasBirak,
  potaAdimi,
  potayiSars,
  sinerjiSec,
  yeniKosuBaslat,
  enYakinCiftiBul,
  kivilcimBonusuYuzde,
  atisOnizle,
  atisOnizleBaslat
} from './simya.js';
import { sahneCiziciOlustur } from './cizim.js';
import { duyuMotoruOlustur } from './ses.js';
import { dil, metin, ondalik } from './metinler.js';
import { dilSeciciKur } from '../kabuk/dil-secici.mjs';
import { platformKur } from '../kabuk/platform.mjs';
import { swKaydet } from '../kabuk/pwa-kayit.mjs';
import { muhurSimgeSvg, yildizSvg } from './simgeler.js';
import { depoOku, depoYaz, kayitVerisiUret, oyunaUygula, ilerlemeGuncelle } from './kayit.js';

const sorgu = new URLSearchParams(location.search);
const urlTohum = Number(sorgu.get('tohum'));
const tohumluAcilis = Number.isInteger(urlTohum) && urlTohum > 0;
const gunlukTohum = (() => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
})();

// Depoya erişim engelliyse (gizli mod, kota) oyun kayıtsız sürer.
let depo = null;
try {
  depo = window.localStorage;
} catch {
  depo = null;
}

const cozulmus = depoOku(depo);
const ilerleme = cozulmus.ilerleme;
// ?tohum= ile açılışta kayıtlı koşu yerine tohumlu yeni koşu başlar. İlerleme ve ayarlar korunur.
const kayitliKosu = tohumluAcilis ? null : cozulmus.kosu;
const oyun = oyunOlustur({
  tohum: tohumluAcilis ? urlTohum : kayitliKosu?.tohum || gunlukTohum,
  ocakKivilcimi: ilerleme.ocakKivilcimi,
  enYuksekDalga: ilerleme.enYuksekDalga,
  enYuksekTekAtis: ilerleme.enYuksekTekAtis
});
oyunaUygula(oyun, kayitliKosu, ilerleme);
if (oyun.durum === 'kayip') oyun.yakinCift = enYakinCiftiBul(oyun);

// Platform köprüsü: yerel uygulamada Capacitor, tarayıcıda web yedeği. Köprü yoksa hiçbir çağrı hata vermez.
const platform = platformKur({ titresimAcik: cozulmus.ayar.titresim });
const YEREL_DARBE = { LIGHT: 'hafif', MEDIUM: 'orta', HEAVY: 'agir' };
const duyu = duyuMotoruOlustur({
  ses: cozulmus.ayar.ses,
  titresim: cozulmus.ayar.titresim,
  // Yerel uygulamada darbe köprüden gider. Tarayıcıda olayın kendi titreşim deseni çalınır.
  titretici(desen, yerel) {
    if (platform.yerel) {
      platform.titret(YEREL_DARBE[yerel] || 'hafif');
      return;
    }
    try {
      navigator.vibrate?.(desen);
    } catch {
      // Titreşim desteklenmiyorsa oyun sessizce sürer.
    }
  }
});

const kok = document.querySelector('.uygulama');
const canvas = document.getElementById('pota-sahne');
const cizici = sahneCiziciOlustur(canvas);

const al = (id) => document.getElementById(id);
const elDalga = al('dalga-etiket');
const elKip = al('dalga-kip');
const elOz = al('oz-deger');
const elAtisSayac = al('atis-sayac');
const elZincir = al('zincir-rozet');
const elIlerleme = al('ilerleme-dolu');
const elCanliDurum = al('canli-bildirim');
const elEldekiIpucu = al('eldeki-ipucu');
const elBildirim = al('sahne-bildirim');

const btnBirak = al('btn-birak');
const btnSars = al('btn-sars');
const btnTorba = al('btn-torba');
const btnAyarlar = al('btn-ayarlar');
const btnPaylas = al('btn-paylas');
const pencereAyarlar = al('ayarlar');
const pencereCikis = al('cikis');
const btnTorbaKapat = al('btn-torba-kapat');
const btnSes = al('btn-ses');
const btnTitresim = al('btn-titresim');
const btnIpucuGec = al('btn-ipucu-gec');
const btnIpucuYeniden = al('btn-ipucu-yeniden');
const btnYeniKosu = al('btn-yeni-kosu');

const cekmece = al('torba-cekmece');
const panelSinerji = al('sinerji-panel');
const izgaraSinerji = al('sinerji-izgara');
const seritKayip = al('kayip-serit');
const panelOgretici = al('ogretici');

// Sabit metinleri yerleştir: data-dil içerik, data-dil-ozellik erişilebilir ad.
function sabitMetinleriYaz() {
  dil.uygula();
  document.title = metin('sayfa.baslik');
}
sabitMetinleriYaz();

function oge(etiket, sinif, icerik) {
  const el = document.createElement(etiket);
  if (sinif) el.className = sinif;
  if (icerik !== undefined) el.textContent = icerik;
  return el;
}

function dugmeMetniYaz(dugme, yazi) {
  const span = dugme.querySelector('.dugme-metin');
  if (span.textContent !== yazi) span.textContent = yazi;
}

function yaz(el, yazi) {
  if (el.textContent !== yazi) el.textContent = yazi;
}

const elementAdi = (tur) => metin(`element.${tur}.ad`);
const muhurAdi = (kod) => metin(`muhur.${kod}.ad`);

// ---------- Kayıt ----------
let yazmaUyarisiVerildi = false;
function kaydet() {
  ilerlemeGuncelle(ilerleme, oyun);
  const tamam = depoYaz(depo, kayitVerisiUret(oyun, duyu.ayar, ilerleme));
  if (!tamam && !yazmaUyarisiVerildi) {
    yazmaUyarisiVerildi = true;
    bildirimGoster(metin('kayit.yazilamadi'), 6000);
    elCanliDurum.textContent = metin('kayit.yazilamadi');
  }
}

// ---------- Sahne bildirimi (atış sonucu, ayıklama, dalga başı) ----------
let bildirimBitis = 0;
function bildirimGoster(yazi, sure = 4200) {
  elBildirim.textContent = yazi;
  elBildirim.hidden = false;
  bildirimBitis = performance.now() + sure;
}
function bildirimGizle() {
  if (!elBildirim.hidden) elBildirim.hidden = true;
  bildirimBitis = 0;
}

// ---------- Nişan ve önizleme ----------
let onizleme = null;
let onizlemeImza = '';
let kareSayaci = 0;

function birakilabilirMi() {
  return oyun.durum === 'oyun' && oyun.torba.length > 0 && oyun.atisBekleme <= 0 && oyun.oz < oyun.hedefOz;
}

// Önizleme işi karelere bölünür: her karede en çok ONIZLEME_BUTCE_MS kadar hesap yapılır.
// Eski önizleme, yenisi hazır olana kadar ekranda kalır. Klavye ve test çağrıları (zorla) hemen bitirir.
const ONIZLEME_BUTCE_MS = 3;
const ONIZLEME_PARCA = 6;
let onizlemeIsi = null;

function onizlemeGuncelle(zorla = false) {
  if (!birakilabilirMi()) {
    onizleme = null;
    onizlemeImza = '';
    onizlemeIsi = null;
    return;
  }
  // Taşlar dururken yalnız nişan ya da pota değişince hesaplanır. Taşlar oynarken saniyede yaklaşık 8 kez yenilenir.
  const imza = `${oyun.nisanX.toFixed(3)}|${oyun.kullanilanAtis}|${oyun.taslar.length}|${oyun.sarsmaHakki}|${
    oyun.aktifAtis ? Math.floor(kareSayaci / 8) : 'd'
  }`;
  if (zorla) {
    onizlemeImza = imza;
    onizlemeIsi = null;
    onizleme = atisOnizle(oyun, oyun.nisanX);
    return;
  }
  if (!onizlemeIsi && imza !== onizlemeImza) {
    onizlemeImza = imza;
    onizlemeIsi = atisOnizleBaslat(oyun, oyun.nisanX);
    if (!onizlemeIsi) onizleme = null;
  }
  if (onizlemeIsi) {
    const bitis = performance.now() + ONIZLEME_BUTCE_MS;
    let bitti = false;
    do {
      bitti = onizlemeIsi.ilerle(ONIZLEME_PARCA);
    } while (!bitti && performance.now() < bitis);
    if (bitti) {
      onizleme = onizlemeIsi.sonuc;
      onizlemeIsi = null;
    }
  }
}

function nisanBolgesiAdi(x) {
  const yuzde = Math.round((Math.abs(x) / 0.3) * 100);
  if (yuzde === 0) return metin('nisan.merkez');
  return metin(x < 0 ? 'nisan.sol' : 'nisan.sag', { yuzde });
}

function onizlemeMetni() {
  if (!onizleme) return '';
  const parcalar = [];
  if (onizleme.ilkMuhurKod) parcalar.push(metin('onizleme.muhur', { muhur: muhurAdi(onizleme.ilkMuhurKod) }));
  if (onizleme.esTas) parcalar.push(metin('onizleme.es', { ad: elementAdi(onizleme.esTas.tur), seviye: onizleme.esTas.seviye }));
  return parcalar.length ? parcalar.join(' ') : metin('onizleme.yok');
}

function nisanAyarla(x) {
  oyun.nisanX = Math.max(-0.3, Math.min(0.3, Math.round(x * 200) / 200));
}

// ---------- Erişilebilir sahne adı ----------
function potaTasOzeti() {
  if (oyun.taslar.length === 0) return metin('aria.pota.bos');
  const liste = oyun.taslar
    .slice(0, 6)
    .map((t) =>
      metin('aria.pota.tas', {
        bolge: metin(t.x < -0.1 ? 'aria.bolge.sol' : t.x > 0.1 ? 'aria.bolge.sag' : 'aria.bolge.orta'),
        ad: elementAdi(t.tur),
        seviye: t.seviye
      })
    )
    .join(metin('liste.ayrac'));
  return metin('aria.pota.dolu', { adet: oyun.taslar.length, liste });
}

let sonAria = '';
function sahneAriaGuncelle() {
  let yazi;
  if (oyun.durum === 'secim') {
    yazi = metin('aria.sahne.secim', { dalga: oyun.dalga, oz: oyun.oz });
  } else if (oyun.durum === 'kayip') {
    const cift = oyun.yakinCift
      ? metin('aria.sahne.cift', {
          a: elementAdi(oyun.yakinCift[0].tur),
          as: oyun.yakinCift[0].seviye,
          b: elementAdi(oyun.yakinCift[1].tur),
          bs: oyun.yakinCift[1].seviye
        })
      : '';
    yazi = metin('aria.sahne.kayip', { eksik: oyun.eksikOz, cift });
  } else {
    const eldeki = oyun.torba[0];
    const tas = eldeki
      ? metin('aria.tas.eldeki', { ad: elementAdi(eldeki.tur), seviye: eldeki.seviye })
      : oyun.sarsmaHakki > 0
        ? metin('aria.tas.sarsma', { adet: oyun.sarsmaHakki })
        : metin('aria.tas.yok');
    yazi = metin('aria.sahne.oyun', {
      dalga: oyun.dalga,
      oz: oyun.oz,
      hedef: oyun.hedefOz,
      atis: oyun.kalanAtis,
      tas,
      pota: potaTasOzeti(),
      nisan: nisanBolgesiAdi(oyun.nisanX),
      onizleme: onizlemeMetni()
    });
  }
  if (yazi !== sonAria) {
    sonAria = yazi;
    canvas.setAttribute('aria-label', yazi);
  }
}

// ---------- Öğretici: ilk üç atışta birer cümle ----------
const ogretici = { aktif: !ilerleme.ipucuGoruldu, taban: 0, sonGosterilen: 0 };

function ogreticiBitir(duyur) {
  ogretici.aktif = false;
  ogretici.sonGosterilen = 0;
  panelOgretici.hidden = true;
  if (!ilerleme.ipucuGoruldu) {
    ilerleme.ipucuGoruldu = true;
    kaydet();
  }
  if (duyur) elCanliDurum.textContent = metin('ogretici.gecildi');
}

function ogreticiGuncelle() {
  if (!ogretici.aktif) {
    if (!panelOgretici.hidden) panelOgretici.hidden = true;
    return;
  }
  const atis = oyun.kullanilanAtis - ogretici.taban;
  if (atis >= 3 || atis < 0) {
    ogreticiBitir(false);
    return;
  }
  if (oyun.durum !== 'oyun') {
    panelOgretici.hidden = true;
    return;
  }
  const sira = atis + 1;
  panelOgretici.hidden = false;
  if (ogretici.sonGosterilen !== sira) {
    ogretici.sonGosterilen = sira;
    al('ogretici-etiket').textContent = metin('ogretici.etiket', { sira });
    // Görünür ipucu aynı zamanda canlı bölgedir, ekran okuyucu değişince okur.
    al('ogretici-metin').textContent = metin(`ogretici.${sira}`);
  }
}

// ---------- Rehber çekmecesi (yalnız açıkken ve içerik değişince yeniden kurulur) ----------
let rehberImza = '';
function rehberiKur() {
  const bonusYuzde = kivilcimBonusuYuzde(oyun.ocakKivilcimi);
  const imza = JSON.stringify([
    oyun.torba,
    oyun.tamTorba.length,
    oyun.muhurler.map((m) => m.kod),
    oyun.kaliciBonuslar,
    oyun.ocakKivilcimi,
    ilerleme.enYuksekDalga,
    ilerleme.enYuksekTekAtis,
    ilerleme.enCokYildiz
  ]);
  if (imza === rehberImza) return;
  rehberImza = imza;

  yaz(al('torba-ozet'), metin('rehber.ozet', { kalan: oyun.torba.length, toplam: oyun.tamTorba.length }));
  yaz(
    al('rehber-rekor'),
    metin('rehber.rekor', {
      dalga: Math.max(ilerleme.enYuksekDalga, oyun.enYuksekDalga),
      atis: Math.max(ilerleme.enYuksekTekAtis, oyun.enYuksekTekAtis),
      yildiz: Math.max(ilerleme.enCokYildiz, oyun.kosuYildiz || 0)
    })
  );
  yaz(al('rehber-kivilcim'), metin('rehber.kivilcim', { kivilcim: oyun.ocakKivilcimi, bonus: bonusYuzde }));

  const tasEtiketi = (t) =>
    metin('rehber.tasEtiket', { sembol: ELEMENTLER[t.tur].sembol, ad: elementAdi(t.tur), seviye: t.seviye });
  al('torba-listesi').replaceChildren(
    ...(oyun.torba.length
      ? oyun.torba.map((t) => oge('li', 'tas-etiket', tasEtiketi(t)))
      : [oge('li', 'tas-etiket', metin('rehber.torbaBos'))])
  );

  al('nasil-listesi').replaceChildren(
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => oge('li', '', metin(`rehber.nasil.${n}`, { sinir: AYAR.dalgaBasiTasSiniri })))
  );
  al('yildiz-rehberi').replaceChildren(
    oge('li', '', metin('rehber.yildiz.1')),
    oge('li', '', metin('rehber.yildiz.2', { hedef: YILDIZ_KURALLARI.atisArtir })),
    oge('li', '', metin('rehber.yildiz.3', { hedef: YILDIZ_KURALLARI.zincirHedef })),
    oge('li', '', metin('rehber.yildiz.not'))
  );

  const havuzSayim = new Map();
  for (const t of oyun.tamTorba) {
    const anahtar = `${t.tur}:${t.seviye}`;
    havuzSayim.set(anahtar, (havuzSayim.get(anahtar) || 0) + 1);
  }
  const havuzSatir = [...havuzSayim.entries()]
    .map(([k, adet]) => {
      const [tur, seviye] = k.split(':');
      return metin('rehber.havuz.satir', { adet, sembol: ELEMENTLER[tur].sembol, ad: elementAdi(tur), seviye });
    })
    .join(metin('liste.ayrac'));
  const harliSayisi = oyun.kaliciBonuslar.filter((k) => k === 'harli_ocak').length;
  const kepceSayisi = oyun.kaliciBonuslar.filter((k) => k === 'derin_kepce').length;
  const kurallar = [
    harliSayisi ? metin('rehber.havuz.harli', { yuzde: Math.round(harliSayisi * AYAR.harliOcak * 100) }) : '',
    kepceSayisi ? metin('rehber.havuz.kepce', { adet: kepceSayisi }) : ''
  ].filter(Boolean);

  const satir = (baslik, govde) => {
    const li = oge('li');
    li.append(oge('strong', '', baslik), ` ${govde}`);
    return li;
  };
  al('kalici-havuz-listesi').replaceChildren(
    satir(metin('rehber.havuz.tam', { adet: oyun.tamTorba.length }), `${havuzSatir}${metin('liste.nokta')}`),
    satir(metin('rehber.havuz.kurallar'), kurallar.length ? `${kurallar.join(metin('liste.ayrac'))}${metin('liste.nokta')}` : metin('rehber.havuz.kuralYok'))
  );

  al('muhur-listesi').replaceChildren(
    ...oyun.muhurler.map((m) => {
      const li = oge('li', 'simgeli-satir');
      li.insertAdjacentHTML('afterbegin', muhurSimgeSvg(m.kod));
      const govde = oge('span');
      govde.append(oge('strong', '', `${muhurAdi(m.kod)}:`), ` ${metin(`muhur.${m.kod}.aciklama`)}`);
      li.append(govde);
      return li;
    })
  );

  al('element-rehberi').replaceChildren(
    ...Object.entries(ELEMENTLER).map(([tur, b]) => satir(`${b.sembol} ${elementAdi(tur)}:`, metin(`element.${tur}.aciklama`)))
  );
  al('kontrol-listesi').replaceChildren(
    oge('li', '', metin('rehber.kontrol.iptal')),
    oge('li', '', metin('rehber.kontrol.klavye'))
  );
}

// ---------- Dalga sonu ve koşu sonu panelleri ----------
function secimPaneliniKur() {
  const sy = oyun.sonYildiz || { dalga: oyun.dalga, yildiz: 1, kosullar: { gecti: true }, kalanAtis: 0, enUzunZincir: 0 };
  const baslik = al('yildiz-baslik');
  baslik.replaceChildren();
  const yildizlar = oge('span', 'yildiz-sirasi');
  yildizlar.setAttribute('aria-hidden', 'true');
  yildizlar.innerHTML = [1, 2, 3].map((n) => yildizSvg(n <= sy.yildiz)).join('');
  baslik.append(yildizlar, oge('span', '', metin('secim.ozet', { dalga: sy.dalga, yildiz: sy.yildiz })));

  const madde = (tamam, yazi) => {
    const li = oge('li', tamam ? 'yildiz-madde yildiz-tamam' : 'yildiz-madde');
    li.append(oge('strong', '', `${metin(tamam ? 'yildiz.tamam' : 'yildiz.eksik')}:`), ` ${yazi}`);
    return li;
  };
  al('yildiz-listesi').replaceChildren(
    madde(true, metin('yildiz.gecti')),
    madde(!!sy.kosullar.atisArtirdi, metin('yildiz.atis', { hedef: YILDIZ_KURALLARI.atisArtir, adet: sy.kalanAtis || 0 })),
    madde(!!sy.kosullar.zincirKurdu, metin('yildiz.zincir', { hedef: YILDIZ_KURALLARI.zincirHedef, adet: sy.enUzunZincir || 0 }))
  );

  izgaraSinerji.replaceChildren(
    ...oyun.secenekler.map((s, idx) => {
      const kart = oge('button', 'sinerji-kart');
      kart.type = 'button';
      kart.dataset.sinerji = String(idx);
      kart.append(oge('span', 'sinerji-tur', metin(`sinerji.tip.${s.tip}`)));
      const ad = oge('span', 'sinerji-ad');
      if (s.tip === 'muhur') ad.insertAdjacentHTML('afterbegin', muhurSimgeSvg(s.kod));
      ad.append(oge('span', 'sinerji-ad-metin', s.tip === 'muhur' ? muhurAdi(s.kod) : metin(`sinerji.${s.kod}.ad`)));
      kart.append(ad);
      kart.append(oge('span', 'sinerji-metin', metin(s.tip === 'muhur' ? `muhur.${s.kod}.aciklama` : `sinerji.${s.kod}.aciklama`)));
      return kart;
    })
  );
}

function kayipPaneliniKur() {
  const o = oyun.ozet || {
    dalga: oyun.dalga,
    enIyiAtis: oyun.kosuEnIyiAtis || 0,
    yildiz: oyun.kosuYildiz || 0,
    oncekiRekorDalga: oyun.enYuksekDalga,
    oncekiRekorAtis: oyun.enYuksekTekAtis,
    yeniDalgaRekoru: false,
    yeniAtisRekoru: false
  };
  yaz(al('kayip-baslik'), metin('kayip.baslik', { eksik: oyun.eksikOz }));

  const satir = (etiket, deger) => {
    const kutu = oge('div', 'ozet-satir');
    kutu.append(oge('dt', '', etiket), oge('dd', '', deger));
    return kutu;
  };
  al('kosu-ozeti').replaceChildren(
    satir(metin('ozet.dalga'), metin('ozet.deger', { deger: o.dalga, rekor: Math.max(o.dalga, oyun.enYuksekDalga) })),
    satir(
      metin('ozet.tekAtis'),
      metin('ozet.degerOz', { deger: o.enIyiAtis, rekor: Math.max(o.enIyiAtis, oyun.enYuksekTekAtis) })
    ),
    satir(metin('ozet.yildiz'), metin('ozet.deger', { deger: o.yildiz, rekor: Math.max(o.yildiz, ilerleme.enCokYildiz) }))
  );

  const rekorlar = [];
  if (o.yeniDalgaRekoru) rekorlar.push(metin('ozet.rekor.dalga', { dalga: o.dalga }));
  if (o.yeniAtisRekoru) rekorlar.push(metin('ozet.rekor.atis', { oz: o.enIyiAtis }));
  const elRekor = al('kayip-rekor');
  elRekor.classList.toggle('kayip-rekor-yeni', rekorlar.length > 0);
  yaz(elRekor, rekorlar.length ? rekorlar.join(' ') : metin('ozet.rekor.yok'));

  yaz(
    al('kayip-alt'),
    metin('kayip.kivilcim', {
      kazanc: oyun.sonKivilcim || 0,
      toplam: oyun.ocakKivilcimi,
      bonus: kivilcimBonusuYuzde(oyun.ocakKivilcimi)
    })
  );
}

// ---------- Ekran güncelleme ----------
let sonDurum = '';

function ekraniGuncelle(zorla = false) {
  yaz(elDalga, metin('dalga.etiket', { dalga: oyun.dalga }));
  yaz(elKip, metin(`kip.${oyun.kip?.tur || 'normal'}`));
  yaz(elOz, metin('oz.deger', { oz: oyun.oz, hedef: oyun.hedefOz }));
  yaz(elAtisSayac, metin('atis.sayac', { adet: oyun.kalanAtis }));

  if (oyun.aktifAtis && oyun.zincirCarpani > 1.05) {
    elZincir.hidden = false;
    yaz(elZincir, metin('zincir.rozet', { carpan: ondalik(oyun.zincirCarpani) }));
  } else if (!elZincir.hidden) {
    elZincir.hidden = true;
  }

  const oran = Math.min(100, Math.max(0, ((oyun.oz - oyun.oncekiHedef) / Math.max(1, oyun.hedefOz - oyun.oncekiHedef)) * 100));
  elIlerleme.style.width = `${oran.toFixed(1)}%`;

  const hedefDoldu = oyun.oz >= oyun.hedefOz;
  btnBirak.setAttribute('aria-disabled', String(!birakilabilirMi()));
  if (hedefDoldu && oyun.durum === 'oyun') {
    dugmeMetniYaz(btnBirak, metin('dugme.hedefDoldu'));
  } else if (oyun.torba.length > 0) {
    const t = oyun.torba[0];
    dugmeMetniYaz(
      btnBirak,
      metin(t.seviye > 1 ? 'dugme.birak.seviye' : 'dugme.birak', {
        ad: elementAdi(t.tur),
        sembol: ELEMENTLER[t.tur].sembol,
        seviye: t.seviye
      })
    );
  } else {
    dugmeMetniYaz(btnBirak, metin('dugme.atisBitti'));
  }

  const sarsPasif = oyun.durum !== 'oyun' || oyun.sarsmaHakki <= 0 || oyun.taslar.length === 0;
  btnSars.setAttribute('aria-disabled', String(sarsPasif));
  dugmeMetniYaz(btnSars, metin('dugme.sars', { adet: oyun.sarsmaHakki }));
  dugmeMetniYaz(btnTorba, metin('dugme.torba', { adet: oyun.torba.length }));

  btnSes.setAttribute('aria-pressed', String(duyu.ayar.ses));
  dugmeMetniYaz(btnSes, metin(duyu.ayar.ses ? 'dugme.ses.acik' : 'dugme.ses.kapali'));
  btnTitresim.setAttribute('aria-pressed', String(duyu.ayar.titresim));
  dugmeMetniYaz(btnTitresim, metin(duyu.ayar.titresim ? 'dugme.titresim.acik' : 'dugme.titresim.kapali'));

  // Eldeki taşın adı, seviyesi ve özelliği ile sıradaki taş
  if (oyun.durum === 'oyun' && oyun.torba.length > 0) {
    const t = oyun.torba[0];
    const parcalar = [
      metin('eldeki.tas', {
        sembol: ELEMENTLER[t.tur].sembol,
        ad: elementAdi(t.tur),
        seviye: t.seviye,
        aciklama: metin(`element.${t.tur}.aciklama`)
      })
    ];
    if (oyun.torba.length > 1) {
      const s = oyun.torba[1];
      parcalar.push(metin('eldeki.siradaki', { sembol: ELEMENTLER[s.tur].sembol, ad: elementAdi(s.tur) }));
    }
    if (oyun.taslar.length === 0) parcalar.push(metin('eldeki.sarsNotu'));
    elEldekiIpucu.hidden = false;
    yaz(elEldekiIpucu, parcalar.join(' '));
  } else if (oyun.durum === 'oyun' && oyun.torba.length === 0 && oyun.sarsmaHakki > 0 && oyun.taslar.length > 0) {
    elEldekiIpucu.hidden = false;
    yaz(elEldekiIpucu, metin('eldeki.atisBitti'));
  } else {
    elEldekiIpucu.hidden = true;
  }

  sahneAriaGuncelle();
  ogreticiGuncelle();
  if (!cekmece.hidden) rehberiKur();

  if (zorla || oyun.durum !== sonDurum) {
    sonDurum = oyun.durum;
    kok.dataset.durum = oyun.durum;
    cizici.kirlet();
    // Panel açılınca eski atış bildirimi sahnede kalmaz. Sonuç canlı bölgede ve panelde okunur.
    if (oyun.durum !== 'oyun') bildirimGizle();

    if (oyun.durum === 'secim') {
      panelSinerji.hidden = false;
      seritKayip.hidden = true;
      secimPaneliniKur();
      elCanliDurum.textContent = metin('secim.canli', { dalga: oyun.dalga, yildiz: oyun.sonYildiz?.yildiz || 1 });
      if (document.documentElement.hasAttribute('data-klavye')) izgaraSinerji.querySelector('button')?.focus();
    } else if (oyun.durum === 'kayip') {
      panelSinerji.hidden = true;
      seritKayip.hidden = false;
      kayipPaneliniKur();
      elCanliDurum.textContent = metin('kayip.canli', { dalga: oyun.dalga, eksik: oyun.eksikOz });
      if (document.documentElement.hasAttribute('data-klavye')) btnYeniKosu.focus();
    } else {
      panelSinerji.hidden = true;
      seritKayip.hidden = true;
    }
  }
}

// ---------- Eylemler ----------
function birakDene() {
  if (!tasBirak(oyun, oyun.nisanX)) return false;
  bildirimGizle();
  kaydet();
  ekraniGuncelle();
  return true;
}

function sarsDene() {
  if (!potayiSars(oyun)) return false;
  bildirimGoster(metin('sars.sonuc'), 2400);
  elCanliDurum.textContent = metin('sars.sonuc');
  kaydet();
  ekraniGuncelle();
  return true;
}

function atisIptal() {
  duyu.olayIsle({ tur: 'iptal' });
  bildirimGoster(metin('atis.iptal'), 2600);
  elCanliDurum.textContent = metin('atis.iptal');
}

// İşaretçi etkileşimi ve WCAG 2.5.2 işaretçi iptali (yalnız birincil tuş, sahne dışında bırakınca iptal).
// Konum offsetX ve offsetY ile okunur, yerleşim ölçümü yapılmaz.
let aktifPointer = null;

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || oyun.durum !== 'oyun') return;
  aktifPointer = e.pointerId;
  oyun.nisanIptal = false;
  canvas.setPointerCapture(e.pointerId);
  nisanAyarla(cizici.ekrandanNormX(e.offsetX));
  bildirimGizle();
});

canvas.addEventListener('pointermove', (e) => {
  if (oyun.durum !== 'oyun') return;
  if (aktifPointer === e.pointerId) {
    const iceride = cizici.sahneIcindeMi(e.offsetX, e.offsetY);
    oyun.nisanIptal = !iceride;
    if (iceride) nisanAyarla(cizici.ekrandanNormX(e.offsetX));
  } else if (e.pointerType === 'mouse' && aktifPointer === null) {
    nisanAyarla(cizici.ekrandanNormX(e.offsetX));
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (aktifPointer !== e.pointerId) return;
  aktifPointer = null;
  const iceride = cizici.sahneIcindeMi(e.offsetX, e.offsetY);
  oyun.nisanIptal = false;
  if (!iceride) {
    atisIptal();
    return;
  }
  nisanAyarla(cizici.ekrandanNormX(e.offsetX));
  birakDene();
});

canvas.addEventListener('pointercancel', () => {
  if (aktifPointer !== null) atisIptal();
  aktifPointer = null;
  oyun.nisanIptal = false;
});

function okIleNisanAl(e) {
  if (oyun.durum !== 'oyun') return false;
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return false;
  e.preventDefault();
  const adim = e.shiftKey ? 0.025 : 0.065;
  nisanAyarla(oyun.nisanX + (e.key === 'ArrowLeft' ? -adim : adim));
  bildirimGizle();
  onizlemeGuncelle(true);
  sahneAriaGuncelle();
  // Klavye ve ekran okuyucu için önizleme bilgisi metinle verilir.
  elCanliDurum.textContent = metin('canli.nisan', { bolge: nisanBolgesiAdi(oyun.nisanX), onizleme: onizlemeMetni() });
  return true;
}

canvas.addEventListener('keydown', (e) => {
  if (oyun.durum !== 'oyun') return;
  if (okIleNisanAl(e)) return;
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    birakDene();
  } else if (e.key === 's' || e.key === 'S') {
    e.preventDefault();
    sarsDene();
  }
});

btnBirak.addEventListener('keydown', okIleNisanAl);
btnBirak.addEventListener('click', () => {
  if (btnBirak.getAttribute('aria-disabled') === 'true') return;
  birakDene();
});
btnSars.addEventListener('click', () => {
  if (btnSars.getAttribute('aria-disabled') === 'true') return;
  sarsDene();
});

function cekmeceKapat(odakDonsun = true) {
  if (cekmece.hidden) return false;
  cekmece.hidden = true;
  btnTorba.setAttribute('aria-expanded', 'false');
  if (odakDonsun) btnTorba.focus();
  return true;
}

btnTorba.addEventListener('click', () => {
  cekmece.hidden = !cekmece.hidden;
  btnTorba.setAttribute('aria-expanded', String(!cekmece.hidden));
  rehberImza = '';
  ekraniGuncelle();
});
btnTorbaKapat.addEventListener('click', () => cekmeceKapat(true));

cekmece.addEventListener('keydown', (e) => {
  const altBolge = cekmece.closest('.alt-bolge');
  if (!altBolge) return;
  if (e.key === 'ArrowDown') altBolge.scrollBy({ top: 48, behavior: 'auto' });
  else if (e.key === 'ArrowUp') altBolge.scrollBy({ top: -48, behavior: 'auto' });
});

addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && cekmeceKapat(true)) e.preventDefault();
});

btnSes.addEventListener('click', () => {
  duyu.ayar.ses = !duyu.ayar.ses;
  kaydet();
  ekraniGuncelle();
});
btnTitresim.addEventListener('click', () => {
  duyu.ayar.titresim = !duyu.ayar.titresim;
  platform.titresimAyarla(duyu.ayar.titresim);
  if (duyu.ayar.titresim) platform.titret('secim');
  kaydet();
  ekraniGuncelle();
});

btnIpucuGec.addEventListener('click', () => {
  const klavye = document.documentElement.hasAttribute('data-klavye');
  ogreticiBitir(true);
  if (klavye) canvas.focus();
});
btnIpucuYeniden.addEventListener('click', () => {
  ogretici.aktif = true;
  ogretici.taban = oyun.kullanilanAtis;
  ogretici.sonGosterilen = 0;
  cekmeceKapat(true);
  ekraniGuncelle();
  elCanliDurum.textContent = metin('ogretici.yeniden');
});

izgaraSinerji.addEventListener('click', (e) => {
  const kart = e.target.closest('[data-sinerji]');
  if (!kart) return;
  if (sinerjiSec(oyun, Number(kart.dataset.sinerji))) {
    kaydet();
    ekraniGuncelle(true);
    if (document.documentElement.hasAttribute('data-klavye')) canvas.focus();
  }
});

btnYeniKosu.addEventListener('click', () => {
  ilerlemeGuncelle(ilerleme, oyun);
  ilerleme.kosuSayisi += 1;
  yeniKosuBaslat(oyun, oyun.tohum + 1);
  onizlemeImza = '';
  kaydet();
  ekraniGuncelle(true);
  const yazi = metin('kosu.basladi', { hedef: oyun.hedefOz });
  bildirimGoster(yazi, 2600);
  elCanliDurum.textContent = yazi;
  if (document.documentElement.hasAttribute('data-klavye')) canvas.focus();
});

// ---------- Ayarlar penceresi: dil, ses, titreşim, güncelleme, gizlilik ----------
dilSeciciKur(al('dil-yeri'), dil);
btnAyarlar.addEventListener('click', () => {
  if (!pencereAyarlar.open) pencereAyarlar.showModal();
});
al('btn-ayarlar-kapat').addEventListener('click', () => pencereAyarlar.close());

// Dil değişince bütün metinler, sahne adı ve Canvas yeniden yazılır. Oyun durumu değişmez.
dil.dinle(() => {
  sabitMetinleriYaz();
  rehberImza = '';
  sonAria = '';
  ogretici.sonGosterilen = 0;
  bildirimGizle();
  ekraniGuncelle(true);
});

// ---------- Paylaşım: yerel paylaşım penceresi, Web Share, pano sırasıyla ----------
btnPaylas.addEventListener('click', async () => {
  const o = oyun.ozet || { dalga: oyun.dalga, enIyiAtis: oyun.kosuEnIyiAtis || 0, yildiz: oyun.kosuYildiz || 0 };
  const sonuc = await platform.paylas({
    baslik: metin('oyun.ad'),
    metin: metin('paylas.metin', { dalga: o.dalga, oz: o.enIyiAtis, yildiz: o.yildiz }),
    // Yerel uygulamada adres paylaşılmaz. Güvenli bağlantıyla açılan sitede oyunun kendi adresi eklenir.
    url: !platform.yerel && location.protocol === 'https:' ? location.origin + location.pathname : ''
  });
  if (sonuc === 'pano') elCanliDurum.textContent = metin('kabuk.kopyalandi');
  else if (sonuc === 'yok') elCanliDurum.textContent = metin('paylas.yok');
  if (sonuc === 'pano' || sonuc === 'yok') bildirimGoster(elCanliDurum.textContent, 3200);
});

// ---------- Geri tuşu: önce açık katman kapanır, sonra çıkış onayı sorulur ----------
// Son eklenen işleyici önce çalışır.
platform.geriEkle(() => {
  pencereCikis.showModal();
  return true;
});
platform.geriEkle(() => cekmeceKapat(true));
platform.geriEkle(() => {
  if (!pencereAyarlar.open) return false;
  pencereAyarlar.close();
  return true;
});
platform.geriEkle(() => {
  if (!pencereCikis.open) return false;
  pencereCikis.close();
  return true;
});
al('btn-cikis-hayir').addEventListener('click', () => pencereCikis.close());
al('btn-cikis-evet').addEventListener('click', async () => {
  kaydet();
  pencereCikis.close();
  await platform.cik();
});
platform.durumCubugu('koyu');
platform.disBaglantilariBagla();

// ---------- Service worker: yeni sürüm oyunu yarıda kesmez, oyuncu Ayarlar içinden yeniler ----------
let guncellemeUygula = null;
al('btn-guncelle').addEventListener('click', () => {
  kaydet();
  guncellemeUygula?.();
});
swKaydet({
  guncellemeHazir(uygula) {
    guncellemeUygula = uygula;
    al('guncelleme').hidden = false;
  }
}).then((s) => {
  document.body.dataset.sw = s.durum;
});

window.__POTA_GERI__ = () => platform.geri();
window.__POTA_DIL__ = () => ({ kod: dil.kod, yon: dil.yon, eksikler: [...dil.eksikler] });

// ---------- Oyun olayları: ses, titreşim ve bildirim ----------
let birlesmeSayisi = 0;
function olaylariIsle() {
  const satirlar = [];
  let atisBitti = false;
  while (oyun.olaylar.length > 0) {
    const olay = oyun.olaylar.shift();
    if ((olay.tur === 'birak' || olay.tur === 'sarsma') && !oyun.dalgaAtislari.length) window.KG?.begin('pota');
    if (olay.tur === 'dalga_tamam' || olay.tur === 'kayip') dalgaGelisiminiKaydet(oyun, olay.tur === 'dalga_tamam');
    if (olay.tur === 'atis_sonu') {
      atisBitti = true;
      if (olay.oz <= 0) {
        duyu.olayIsle({ tur: 'bos_atis' });
        satirlar.push(metin('atis.sonuc.bos'));
      } else if (olay.zincir >= 2) {
        satirlar.push(metin('atis.sonuc', { oz: olay.oz, zincir: olay.zincir }));
      } else {
        satirlar.push(metin('atis.sonuc.tek', { oz: olay.oz }));
      }
      continue;
    }
    duyu.olayIsle(olay);
    if (olay.tur === 'birlesme') birlesmeSayisi += 1;
    if (olay.tur === 'ayiklama') {
      satirlar.push(metin(`ayiklama.${olay.neden}`, { adet: olay.adet }));
    } else if (olay.tur === 'dalga_basi') {
      satirlar.push(
        olay.kip === 'normal'
          ? metin('dalga.basi.normal', { dalga: oyun.dalga, hedef: oyun.hedefOz })
          : metin(`dalga.basi.${olay.kip}`)
      );
    }
  }
  if (satirlar.length > 0) {
    const yazi = satirlar.join(' ');
    bildirimGoster(yazi);
    // Dalga ve koşu sonu duyuruları ekraniGuncelle içinde yapılır, burada ezilmez.
    if (oyun.durum === 'oyun') {
      elCanliDurum.textContent = atisBitti
        ? `${yazi} ${metin('canli.durum', { oz: oyun.oz, hedef: oyun.hedefOz, adet: oyun.kalanAtis })}`
        : yazi;
    }
  }
}

// ---------- Test kancaları ----------
window.__POTA_DURUM__ = () => ({
  dalga: oyun.dalga,
  kip: metin(`kip.${oyun.kip?.tur || 'normal'}`),
  oz: oyun.oz,
  hedefOz: oyun.hedefOz,
  durum: oyun.durum,
  tasSayisi: oyun.taslar.length,
  kullanilanAtis: oyun.kullanilanAtis,
  kalanAtis: oyun.kalanAtis,
  sarsmaHakki: oyun.sarsmaHakki,
  muhurSayisi: oyun.muhurler.length,
  aktifAtis: oyun.aktifAtis,
  birakilabilir: birakilabilirMi(),
  ocakKivilcimi: oyun.ocakKivilcimi,
  enYuksekDalga: oyun.enYuksekDalga,
  enYuksekTekAtis: oyun.enYuksekTekAtis,
  kosuYildiz: oyun.kosuYildiz,
  sonYildiz: oyun.sonYildiz ? oyun.sonYildiz.yildiz : 0,
  ipucuGoruldu: ilerleme.ipucuGoruldu,
  nisanX: oyun.nisanX,
  birlesmeSayisi,
  sesDuraklatildi: duyu.duraklatildi
});

window.__POTA_CANVAS_YAZI_PX__ = () => cizici.tabanYaziPx();

const kareOlcum = { is: [], aralik: [] };
window.__POTA_SAYAC__ = (sifirla = false) => {
  const ort = (d) => (d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0);
  const sonuc = {
    ...cizici.sayac(),
    kareIsOrtMs: ort(kareOlcum.is),
    kareIsMaksMs: kareOlcum.is.length ? Math.max(...kareOlcum.is) : 0,
    kareAralikOrtMs: ort(kareOlcum.aralik),
    olculenKare: kareOlcum.is.length
  };
  if (sifirla) {
    kareOlcum.is.length = 0;
    kareOlcum.aralik.length = 0;
  }
  return sonuc;
};

window.__POTA_ONIZLEME__ = (x) => {
  const p = atisOnizle(oyun, x);
  return p ? { ilkMuhurKod: p.ilkMuhurKod, esTasId: p.esTasId, nokta: p.noktalar.length } : null;
};
window.__POTA_NISAN__ = (x) => {
  nisanAyarla(x);
  onizlemeGuncelle(true);
  sahneAriaGuncelle();
};

window.__POTA_TEST_DURUM__ = (hedefDurum) => {
  if (pencereAyarlar.open) pencereAyarlar.close();
  if (pencereCikis.open) pencereCikis.close();
  cekmece.hidden = true;
  btnTorba.setAttribute('aria-expanded', 'false');
  if (hedefDurum === 'oyun') {
    yeniKosuBaslat(oyun, 20270101);
  } else if (hedefDurum === 'secim') {
    oyun.durum = 'oyun';
    oyun.aktifAtis = false;
    oyun.oz = oyun.hedefOz;
    potaAdimi(oyun, 1 / 60);
  } else if (hedefDurum === 'kayip') {
    oyun.durum = 'oyun';
    oyun.aktifAtis = false;
    oyun.torba = [];
    oyun.kalanAtis = 0;
    oyun.sarsmaHakki = 0;
    oyun.oz = oyun.hedefOz - 28;
    oyun.taslar = [
      { id: 901, tur: 'kor', seviye: 2, x: -0.11, y: 0.78, vx: 0, vy: 0, r: 0.088, olcek: 1, dokundu: new Set() },
      { id: 902, tur: 'kor', seviye: 2, x: 0.11, y: 0.78, vx: 0, vy: 0, r: 0.088, olcek: 1, dokundu: new Set() }
    ];
    potaAdimi(oyun, 1 / 60);
  } else if (hedefDurum === 'hedef') {
    // Atış sürerken hedef dolar: seçim panelinin bekletmeden açıldığını sınamak için
    yeniKosuBaslat(oyun, 20270101);
    tasBirak(oyun, 0.2);
    oyun.oz = oyun.hedefOz + 1;
  } else if (hedefDurum === 'dolu') {
    // Performans ölçümü: 22 taşlı, birleşmeyen kalabalık sahne
    yeniKosuBaslat(oyun, 20270101);
    // Her taşın tür ve seviye ikilisi farklıdır, böylece taşlar birleşmez ve sayı 22 kalır.
    // Fizik yarıçapı küçük tutulur ki hepsi potaya sığsın. Çizim gerçek seviye boyutunu kullanır.
    const turler = Object.keys(ELEMENTLER).filter((t) => t !== 'katalizor');
    oyun.taslar = Array.from({ length: 22 }, (_, i) => ({
      id: 1000 + i,
      tur: turler[i % turler.length],
      seviye: 1 + Math.floor(i / turler.length),
      x: -0.25 + (i % 6) * 0.1,
      y: 0.55 + Math.floor(i / 6) * 0.11,
      vx: 0,
      vy: 0,
      r: 0.05,
      olcek: 1,
      dokundu: new Set()
    }));
    oyun.sonTasId = 2000;
    oyun.sarsmaHakki = 9;
  }
  onizlemeImza = '';
  ekraniGuncelle(true);
};

// ---------- Ana döngü: sabit adımlı fizik, görünürlük duraklatması ----------
const hareketKisiti = matchMedia('(prefers-reduced-motion: reduce)');
const ADIM = 1 / 60;
let sonZaman = performance.now();
let birikim = 0;
let duraklatildi = document.hidden;

// Arka planda ses durur, oyun bekler ve son durum yazılır. Yerel uygulamada köprünün olayları da buraya gelir.
platform.arkaPlanda(() => {
  duraklatildi = true;
  duyu.durdur();
  kaydet();
});
platform.onPlanda(() => {
  duraklatildi = false;
  duyu.surdur();
  sonZaman = performance.now();
  birikim = 0;
});

function dongu(simdi) {
  requestAnimationFrame(dongu);
  const aralik = simdi - sonZaman;
  sonZaman = simdi;
  if (duraklatildi) return;
  const isBasi = performance.now();
  kareSayaci += 1;

  const oncekiDurum = oyun.durum;
  const oncekiOz = oyun.oz;
  const oncekiBekleme = oyun.atisBekleme > 0;
  const oncekiAktif = oyun.aktifAtis;

  // Fizik ekran yenileme hızından bağımsızdır: hep 1/60 saniyelik adımlarla ilerler.
  birikim = Math.min(0.1, birikim + aralik / 1000);
  let adimSayisi = 0;
  while (birikim >= ADIM && adimSayisi < 4) {
    potaAdimi(oyun, ADIM);
    birikim -= ADIM;
    adimSayisi += 1;
  }

  olaylariIsle();

  const beklemeBitti = oncekiBekleme && oyun.atisBekleme <= 0;
  const atisDuruldu = oncekiAktif && !oyun.aktifAtis;
  if (beklemeBitti || atisDuruldu || oyun.oz !== oncekiOz || oyun.durum !== oncekiDurum) {
    if (atisDuruldu || oyun.durum !== oncekiDurum) kaydet();
    ekraniGuncelle();
  }

  if (bildirimBitis && simdi > bildirimBitis) bildirimGizle();

  const oncekiOnizleme = onizleme;
  onizlemeGuncelle();
  if (onizleme !== oncekiOnizleme) sahneAriaGuncelle();

  cizici.ciz(oyun, hareketKisiti.matches, onizleme);

  kareOlcum.is.push(performance.now() - isBasi);
  kareOlcum.aralik.push(aralik);
  if (kareOlcum.is.length > 600) {
    kareOlcum.is.shift();
    kareOlcum.aralik.shift();
  }
}

ekraniGuncelle(true);
requestAnimationFrame(dongu);
document.body.dataset.hazir = '';
