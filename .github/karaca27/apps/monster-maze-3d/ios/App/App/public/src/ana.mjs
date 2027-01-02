import { rotaOlayi } from './metin/gelisim-tr.mjs';
// Monster Maze 3D: oyun akışı. Kurallar src/kurallar, görüntü src/sahne, ekranlar src/arayuz içindedir.
import { LEVELS, bolumDuzeni } from './kurallar/icerik.mjs';
import { SABIT, yeniDurum, bas, birak, hepsiniBirak, ilerlet, lavDurumu, duvarMi, YONLER } from './kurallar/motor.mjs';
import { sonucHesapla } from './kurallar/hedefler.mjs';
import { kayitOku, kayitYaz, sonucuIsle, ayarOku, ayarYaz, yildiz } from './kurallar/kayit.mjs';
import { dil } from './dil.mjs';
import { dilSeciciKur } from '../kabuk/dil-secici.mjs';
import { swKaydet } from '../kabuk/pwa-kayit.mjs';
import { t, dilBagla, metinleriYerlestir, sureMetni } from './metin/metin.mjs';
import { klavyeModuKur } from './arayuz/klavye-modu.mjs';
import { sesKur } from './arayuz/ses.mjs';
import { titresimKur } from './arayuz/titresim.mjs';
import { girdiKur } from './arayuz/girdi.mjs';
import { hudKur } from './arayuz/hud.mjs';
import { haritaKur } from './arayuz/harita.mjs';
import { ipucuKur } from './arayuz/ipucu.mjs';
import { ekranlarKur } from './arayuz/ekranlar.mjs';
import { KAHRAMANLAR } from './sahne/karakter.mjs';
import { sahneKur } from './sahne/sahne.mjs';

const testModu = new URLSearchParams(location.search).has('test');
const kok = document.documentElement;
const depo = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem() { throw new Error('depo yok'); } }; } })();

const BEKLEME = Object.freeze({ SONUC_MS: 900, BITTI_MS: 700 });

if (dil) {
  dilBagla(dil);
  dil.uygula();
  dilSeciciKur(document.getElementById('dilYeri'), dil);
  dil.dinle(() => {
    dil.uygula();
    metinleriYerlestir();
    ekranlar.nasilCiz();
    ayarlariUygula();
    if (akis.oyun) {
      const ad = t(`bolumAdi.${akis.bolum}`);
      const adMetni = t('hud.bolum', { n: akis.bolum+1, ad });
      hud.bolumAdi(adMetni);
      document.getElementById('duraklatBolum').textContent = adMetni;
      ipucu.yenile();
    }
  });
}
metinleriYerlestir();
klavyeModuKur();

let kayit = kayitOku(depo);
let ayar = ayarOku(depo);
const azHareketSorgu = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const azHareket = () => ayar.hareketAzalt || azHareketSorgu.matches;

const gunluk = { ses: [], titresim: [] };
const ses = sesKur({ acikMi: () => ayar.ses, gunluk: testModu ? gunluk.ses : null });
const titresim = titresimKur({ acikMi: () => ayar.titresim, gunluk: testModu ? gunluk.titresim : null });
const ekranlar = ekranlarKur();
const hud = hudKur();
const harita = haritaKur({
  tuval: document.getElementById('haritaTuvali'),
  kutu: document.getElementById('harita'),
  yonDugmeleri: document.getElementById('yonDugmeleri'),
});

const akis = {
  ekran: 'yukleniyor',
  oyun: null,            // kural motorunun durumu
  bolum: 0,
  ayarKaynagi: 'menu',   // ayarlar hangi ekrandan açıldı
  grafikOncesi: 'menu',
  sira: 0,               // zamanlayıcıları geçersiz kılmak için
  sonSonuc: null,
  kirli: true,           // sahne bir kare çizilmeli
  elle: false,           // test: döngü elle sürülür
  kayitUyarisi: false,
};

function ayarlariUygula() {
  kok.toggleAttribute('data-az-hareket', azHareket());
  kok.toggleAttribute('data-yon-hep', ayar.yonDugmeleri);
  ekranlar.ayarlariCiz(ayar, azHareketSorgu.matches);
  akis.kirli = true;
}

function ayarKaydet() {
  ayarYaz(depo, ayar);
  ayarlariUygula();
}

function kaydet() {
  if (kayitYaz(depo, kayit)) return;
  if (!akis.kayitUyarisi) { akis.kayitUyarisi = true; ekranlar.bildir(t('duyuru.kayitYazilamadi')); }
}

const ipucu = ipucuKur({
  gorulenOku: () => ayar.gorulen,
  gorulenYaz: (ad) => { ayar.gorulen[ad] = true; ayarYaz(depo, ayar); },
  girdiTuru: () => girdi.tur(),
});

let sahne = null;
let grafikDestekYok = false;
try {
  sahne = sahneKur({ kap: document.getElementById('tuvalKabi'), baglamKaybi: () => grafikKaybi() });
} catch {
  grafikDestekYok = true;
}

// ---- Ekran geçişleri ----
function ekranAc(ad, secenek) {
  if (ad === 'duraklat' && akis.oyun) {
    harita.ciz(akis.oyun, true, document.getElementById('buyukHarita'));
  }
  akis.ekran = ad;
  document.getElementById('gizlilik').hidden = !!akis.oyun;
  akis.kirli = true;
  ekranlar.goster(ad, secenek);
}

function siradakiBolum() {
  for (let i = 0; i <= kayit.highestUnlocked; i++) if (!kayit.completed[i]) return i;
  for (let i = 0; i < LEVELS.length; i++) if (yildiz(kayit, i) < 3) return i;
  return LEVELS.length - 1;
}

function menuAc(secenek) {
  akis.sira++;
  akis.oyun = null;
  const ilkOyun = !kayit.completed.some(Boolean);
  document.getElementById('devamMetni').textContent = ilkOyun ? t('menu.oyna') : t('menu.devam', { n: siradakiBolum() + 1 });
  if (sahne) sahne.menuKur();
  ipucu.gizle();
  ekranAc('menu', secenek);
}

function bolumleriAc(secenek) {
  akis.sira++;
  akis.oyun = null;
  if (sahne) sahne.menuKur();
  ipucu.gizle();
  ekranlar.bolumleriCiz(kayit, bolumBaslat, (i) => ekranlar.duyur(t('bolumler.kilitli', { n: i })));
  ekranAc('bolumler', secenek);
}

function bolumBaslat(idx) {
  if (!sahne) { grafikKaybi(); return; }
  if (idx > kayit.highestUnlocked) return;
  akis.sira++;
  akis.bolum = idx;
  akis.oyun = yeniDurum(idx);
  akis.rota = { adim: 0, aralik: 1, noktalar: [[1, 1]], olaylar: [], basladi: false };
  akis.sonSonuc = null;
  ses.ac();
  sahne.bolumKur(idx, bolumDuzeni(idx));
  const ad = t(`bolumAdi.${idx}`);
  hud.bolumAdi(t('hud.bolum', { n: idx + 1, ad }));
  document.getElementById('duraklatBolum').textContent = t('hud.bolum', { n: idx + 1, ad });
  hud.guncelle(akis.oyun);
  ekranAc('oyun');
  ipucu.bolumBasladi(idx);
  harita.boyutla(akis.oyun);
  harita.ciz(akis.oyun, true);
  ekranlar.duyur(t('duyuru.bolumBasladi', { n: idx + 1, ad }));
}

let haritayaDon = false;

function duraklat(kaynak) {
  if (akis.ekran !== 'oyun' || !akis.oyun || akis.oyun.kazandi || akis.oyun.bitti) return;
  hepsiniBirak(akis.oyun);
  girdi.sifirla();
  haritayaDon = kaynak === 'harita';
  ekranAc('duraklat');
  ekranlar.duyur(t('duyuru.duraklatildi'));
}

function surdur() {
  if (akis.ekran !== 'duraklat') return;
  ses.ac();
  ekranAc('oyun');
  if (haritayaDon) document.getElementById('harita').focus({ preventScroll: true });
  ekranlar.duyur(t('duyuru.suruyor'));
}

function duraklatDegistir() {
  if (akis.ekran === 'oyun') duraklat();
  else if (akis.ekran === 'duraklat') surdur();
}

function ayarlariAc(kaynak) {
  akis.ayarKaynagi = kaynak;
  ekranlar.ayarlariCiz(ayar, azHareketSorgu.matches);
  ekranAc('ayar');
}

function ayarlariKapat() {
  if (akis.ayarKaynagi === 'duraklat') ekranAc('duraklat', { odakSecici: '#btnDuraklatAyar' });
  else menuAc({ odakSecici: '#btnAyarlar' });
}

// Geri hareketi: Esc tuşu ve Android geri düğmesi aynı yolu kullanır.
function geri() {
  switch (akis.ekran) {
    case 'oyun': duraklat(); break;
    case 'duraklat': surdur(); break;
    case 'karakter': karakterKapat(); break;
    case 'ayar': ayarlariKapat(); break;
    case 'nasil': menuAc({ odakSecici: '#btnNasil' }); break;
    case 'bolumler': menuAc({ odakSecici: '#btnBolumler' }); break;
    case 'sonuc': case 'bitti': bolumleriAc(); break;
    case 'zafer': menuAc(); break;
    case 'menu': {
      const uyg = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
      if (uyg && typeof uyg.minimizeApp === 'function') { try { uyg.minimizeApp(); } catch { /* köprü yoksa bir şey olmaz */ } }
      break;
    }
    default: break;
  }
}

function grafikKaybi() {
  if (akis.ekran === 'grafik') return;
  akis.grafikOncesi = akis.ekran;
  if (akis.oyun) hepsiniBirak(akis.oyun);
  ekranlar.grafikCiz(grafikDestekYok);
  ekranAc('grafik');
}

function grafikYeniden() {
  try {
    if (!sahne) sahne = sahneKur({ kap: document.getElementById('tuvalKabi'), baglamKaybi: () => grafikKaybi() });
    else sahne.yenidenKur();
    sahne.karakterSec(kahraman);
    grafikDestekYok = false;
  } catch {
    grafikDestekYok = true;
    ekranlar.grafikCiz(true);
    return;
  }
  const once = akis.grafikOncesi;
  if ((once === 'oyun' || once === 'duraklat') && akis.oyun && !akis.oyun.kazandi && !akis.oyun.bitti) {
    ekranAc('duraklat');
  } else if (once === 'sonuc' || once === 'bitti' || once === 'zafer') {
    ekranAc(once);
  } else {
    menuAc();
  }
}

// ---- Oyun olayları ----
function kazanildi() {
  const idx = akis.bolum;
  const sonuc = sonucHesapla(akis.oyun, LEVELS[idx]);
  const islem = sonucuIsle(kayit, idx, sonuc);
  kayit = islem.kayit;
  kaydet(); // kazanma anında hemen yazılır
  akis.sonSonuc = { idx, sonuc, kayit, rekor: islem.rekor, yeniHedefler: islem.yeniHedefler };
  const sira = akis.sira;
  setTimeout(() => {
    if (sira !== akis.sira) return;
    ekranlar.sonucuCiz(akis.sonSonuc);
    ekranAc('sonuc');
  }, BEKLEME.SONUC_MS);
}

function canBitti(neden) {
  const sira = akis.sira, idx = akis.bolum;
  setTimeout(() => {
    if (sira !== akis.sira) return;
    ekranlar.bittiCiz({ idx, neden });
    ekranAc('bitti');
  }, BEKLEME.BITTI_MS);
}

function olaylariIsle(olaylar) {
  const d = akis.oyun;
  for (const o of olaylar) {
    rotaOlayi(akis.rota, o, d);
    sahne.olay(o, d, azHareket());
    ipucu.olay(o);
    switch (o.tur) {
      case 'adim': ses.cal('adim'); if (o.taze) titresim.titret('adim'); break;
      case 'tas': ses.cal('tas'); titresim.titret('tas'); break;
      case 'carpma':
        ses.cal('carpma'); titresim.titret('carpma');
        break;
      case 'hasar':
        if (o.neden === 'lav') { ses.cal('lav'); titresim.titret('lav'); }
        ekranlar.duyur(t('duyuru.canGitti', { n: Math.max(0, o.kalan) }));
        break;
      case 'kayma': ses.cal('kayma'); titresim.titret('kayma'); break;
      case 'ruzgar': ses.cal('ruzgar'); titresim.titret('ruzgar'); break;
      case 'kapida': ses.cal('kapi'); ekranlar.duyur(t('duyuru.kapida')); break;
      case 'kazandi': ses.cal('kazanma'); titresim.titret('kazanma'); kazanildi(); break;
      case 'bitti': ses.cal('bitti'); titresim.titret('bitti'); canBitti(o.neden); break;
      default: break;
    }
  }
}

// ---- Döngü ----
function adimla(dt) {
  const oyunda = akis.ekran === 'oyun' && akis.oyun;
  if (oyunda) {
    const olaylar = ilerlet(akis.oyun, dt);
    if (olaylar.length) olaylariIsle(olaylar);
    if (akis.oyun) { hud.guncelle(akis.oyun); harita.ciz(akis.oyun); }
  }
  if (!sahne || sahne.kayipMi()) return;
  const menuArkaPlani = !akis.oyun;
  // Çizim: oyunda her kare. Ana menüde kamera döner. Öbür ekranlarda ve hareket azaltmada yalnız gerekince.
  const surekli = oyunda || (akis.ekran === 'menu' && !azHareket());
  if (!surekli && !akis.kirli) return;
  sahne.guncelle(oyunda || menuArkaPlani ? dt : 0, akis.oyun, { azHareket: azHareket() });
  sahne.ciz();
  akis.kirli = false;
}

let onceki = performance.now();
function kare(simdi) {
  requestAnimationFrame(kare);
  const gecen = simdi - onceki;
  onceki = simdi;
  if (akis.elle || document.hidden) return;
  if (!testModu && akis.ekran === 'oyun' && sahne && sahne.kareSuresiBildir(gecen)) akis.kirli = true;
  adimla(Math.min(100, Math.max(0, gecen)));
}

// ---- Girdi ----
const girdi = girdiKur({
  tuvalKabi: document.getElementById('tuvalKabi'),
  yonDugmeleri: document.getElementById('yonDugmeleri'),
  etkinMi: () => akis.ekran === 'oyun' && !!akis.oyun,
  bas: (yon, devam = false) => {
    const oyun = akis.oyun;
    if (!oyun) return;
    // Basılı kalan yöne dönerken yeni bir adım veya duvar hasarı oluşturma.
    if (devam) {
      oyun.tutulan = { yon, bas: oyun.saat };
      return;
    }
    ses.ac();
    bas(oyun, yon);
  },
  birak: (yon) => { if (akis.oyun) birak(akis.oyun, yon); },
  hepsiniBirak: () => { if (akis.oyun) hepsiniBirak(akis.oyun); },
  duraklat: duraklatDegistir,
  geri,
  girdiTuruDegisti: () => { ipucu.yenile(); if (akis.oyun) { harita.boyutla(akis.oyun); harita.ciz(akis.oyun, true); } },
});

const tikla = (id, is) => document.getElementById(id).addEventListener('click', () => { ses.ac(); ses.cal('dugme'); is(); });
let kaynakDugme;
const secimAnahtari = 'monsterMaze3D.karakter';
let kahraman = KAHRAMANLAR[0];
try {
  const ad = depo.getItem(secimAnahtari);
  if (KAHRAMANLAR.includes(ad)) kahraman = ad;
} catch { /* oturumluk */ }
const portre = ad => 'src/portre/' + ad + '.png';
function secimiGoster() {
  sahne?.karakterSec(kahraman);
  for (const dugme of document.querySelectorAll('[data-kahraman]')) {
    dugme.setAttribute('aria-pressed', String(dugme.dataset.kahraman === kahraman));
  }
  for (const img of document.querySelectorAll('.portre')) {
    img.src = portre(kahraman);
    img.alt = kahraman;
  }
  akis.kirli = true;
}
function karakterAc(id) {
  kaynakDugme = id;
  const liste = document.getElementById('kahramanlar');
  if (!liste.childElementCount) for (const ad of KAHRAMANLAR) {
    const dugme = document.createElement('button');
    dugme.className = 'dugme';
    dugme.type = 'button';
    dugme.dataset.kahraman = ad;
    const img = new Image();
    img.src = portre(ad);
    img.alt = '';
    const etiket = document.createElement('span');
    etiket.className = 'etiket';
    etiket.textContent = ad;
    dugme.append(img, etiket);
    dugme.addEventListener('click', () => {
      kahraman = ad;
      secimiGoster();
      ses.cal('dugme');
      try { depo.setItem(secimAnahtari, ad); }
      catch { ekranlar.bildir(t('duyuru.kayitYazilamadi')); }
    });
    liste.append(dugme);
  }
  secimiGoster();
  ekranAc('karakter', {odakSecici:'[aria-pressed=true]'});
}
function karakterKapat() {
  ekranAc(kaynakDugme === 'btnKarakter' ? 'menu' : 'ayar', {odakSecici:'#' + kaynakDugme});
}
secimiGoster();
for (const id of ['btnKarakter', 'btnAyarKarakter']) tikla(id, () => karakterAc(id));
tikla('btnKarakterGeri', karakterKapat);
tikla('btnDevam', () => bolumBaslat(siradakiBolum()));
tikla('btnBolumler', () => bolumleriAc());
tikla('btnAyarlar', () => ayarlariAc('menu'));
tikla('btnNasil', () => { ekranlar.nasilCiz(); ekranAc('nasil'); });
tikla('btnNasilGeri', () => menuAc({ odakSecici: '#btnNasil' }));
tikla('btnBolumGeri', () => menuAc({ odakSecici: '#btnBolumler' }));
tikla('btnDuraklat', duraklat);
tikla('harita', () => duraklat('harita'));
tikla('btnSurdur', surdur);
tikla('btnYeniden', () => bolumBaslat(akis.bolum));
tikla('btnDuraklatAyar', () => ayarlariAc('duraklat'));
tikla('btnCik', () => bolumleriAc());
tikla('btnSonraki', () => {
  if (akis.bolum >= LEVELS.length - 1) { ekranlar.zaferCiz(kayit); ekranAc('zafer'); } else bolumBaslat(akis.bolum + 1);
});
tikla('btnTekrar', () => bolumBaslat(akis.bolum));
tikla('btnSonucBolumler', () => bolumleriAc());
tikla('btnYenidenDene', () => bolumBaslat(akis.bolum));
tikla('btnBittiBolumler', () => bolumleriAc());
tikla('btnZaferMenu', () => menuAc());
tikla('btnAyarGeri', ayarlariKapat);
tikla('btnGrafikYeniden', grafikYeniden);
tikla('btnIpucuGec', () => ipucu.gec());
tikla('ayarSes', () => { ayar.ses = !ayar.ses; ayarKaydet(); if (ayar.ses) ses.cal('tas'); });
tikla('ayarTitresim', () => { ayar.titresim = !ayar.titresim; ayarKaydet(); titresim.titret('tas'); });
tikla('ayarHareket', () => {
  if (azHareketSorgu.matches) { ekranlar.duyur(t('ayar.hareketSistem')); return; }
  ayar.hareketAzalt = !ayar.hareketAzalt; ayarKaydet();
});
tikla('ayarYon', () => { ayar.yonDugmeleri = !ayar.yonDugmeleri; ayarKaydet(); });
tikla('btnOgreticiSifirla', () => { ayar.gorulen = {}; ayarKaydet(); ekranlar.bildir(t('ayar.ogreticiAcildi')); });

// ---- Pencere olayları ----
window.addEventListener('resize', () => {
  if (sahne) sahne.boyutla();
  if (akis.oyun) { harita.boyutla(akis.oyun); harita.ciz(akis.oyun, true); }
  akis.kirli = true;
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    duraklat();       // sekme gizlenince oyun durur, süre işlemez
    ses.sustur();
  } else {
    onceki = performance.now();
    akis.kirli = true;
  }
});
if (azHareketSorgu.addEventListener) azHareketSorgu.addEventListener('change', ayarlariUygula);

// Android geri düğmesi (Capacitor köprüsü varsa).
try {
  const uyg = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (uyg && typeof uyg.addListener === 'function') uyg.addListener('backButton', () => geri());
} catch { /* köprü yoksa tarayıcıda Esc tuşu aynı işi görür */ }

// ---- Test ve ölçüm kancaları: yalnız adres ?test içerince açılır ----
if (testModu) {
  window.__test = {
    durum() {
      const d = akis.oyun;
      const temel = { ekran: akis.ekran, bolum: akis.bolum, azHareket: azHareket(), girdiTuru: girdi.tur() };
      if (!d) return temel;
      return {
        ...temel, px: d.px, py: d.py, can: d.can, azamiCan: d.azamiCan, tas: d.tas, toplamTas: d.toplamTas,
        sureMs: d.sureMs, saat: d.saat, adim: d.adimSayisi, kazandi: d.kazandi, bitti: d.bitti,
        tutulan: d.tutulan ? d.tutulan.yon : null, kapida: d.kapida !== null, gezilen: d.gezilen.size,
        lav: d.lavVar ? lavDurumu(d) : null, hasar: d.hasarSayisi,
      };
    },
    sahne: () => sahne.bilgi(),
    hud: () => ({ yazma: hud.yazma() }),
    harita: () => harita.sayim(),
    kamera: () => sahne.kamera(),
    kameraOtur: () => sahne.kameraOtur(),
    ekranNoktasi: (c, r) => sahne.hucreNoktasi(c, r),
    karakterKapaliMi: () => sahne.karakterKapaliMi(),
    karakterKutusu: () => sahne.karakterKutusu(),
    elleSur(acik) { akis.elle = !!acik; onceki = performance.now(); },
    kare(dt, adet = 1) { for (let i = 0; i < adet; i++) adimla(dt); },
    kareSuresiBildir(ms, adet = 1) { for (let i = 0; i < adet; i++) sahne.kareSuresiBildir(ms); akis.kirli = true; },
    kaliteAyarla(ad) { sahne.kaliteAyarla(ad); akis.kirli = true; },
    gunluk: () => ({ ses: gunluk.ses.slice(), titresim: gunluk.titresim.slice() }),
    gunlukTemizle() { gunluk.ses.length = 0; gunluk.titresim.length = 0; },
    geri,
    baglamKaybet: () => sahne.baglamKaybet(),
    sureMetni,
    duvarYonu() {
      const d = akis.oyun;
      return Object.keys(YONLER).find((y) => duvarMi(d, d.px + YONLER[y][0], d.py + YONLER[y][1]));
    },
    // Düzen ve akış testleri için oyuncuyu taşır. Kural çalıştırmaz.
    durumYaz({ px, py, can, saat }) {
      const d = akis.oyun;
      if (px !== undefined) { d.px = px; d.py = py; d.kayma = null; d.kapida = null; }
      if (can !== undefined) d.can = can;
      if (saat !== undefined) { d.saat = saat; d.sonAdim = -1e9; d.sonYanma = Math.floor(saat / SABIT.LAV_PERIYOT_MS); }
      d.korumaBitis = -1e9;
      d.kuyruk = null; d.tutulan = null;
    },
  };
}

// ---- Başlangıç ----
// Test kipinde kalite kademesi adresten seçilebilir. Yazılımla çizen deneme makinesinde testler böyle hızlanır.
if (testModu && sahne) {
  const istenen = new URLSearchParams(location.search).get('kalite');
  if (istenen === 'yuksek' || istenen === 'orta' || istenen === 'dusuk') sahne.kaliteAyarla(istenen);
}
ayarlariUygula();
ekranlar.nasilCiz();
if (sahne) menuAc(); else grafikKaybi();
document.body.dataset.hazir='';
if (!testModu) swKaydet();
requestAnimationFrame(kare);
