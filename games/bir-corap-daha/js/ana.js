// Bir Çorap Daha: giriş, döngü, HUD ve kayıt. Kural js/kural.js içindedir. Ekran metni js/metin.js içindedir.
import './klavye.js';
import * as K from './kural.js';
import { cizimOlustur, FERMUAR_BAS, FERMUAR_YOL } from './cizim.js';
import { sesOlustur } from './ses.js';
import { titresimOlustur } from './titresim.js';
import { tokenOku } from './tokenlar.js';
import { hareketOlustur } from './hareket.js';
import { ANAHTAR, depoCoz, enIyiYaz, hedefYaz } from './depo.js';
import { dilKur } from '../kabuk/dil.mjs';
import { dilSeciciKur } from '../kabuk/dil-secici.mjs';
import { swKaydet } from '../kabuk/pwa-kayit.mjs';
import { platformKur } from '../kabuk/platform.mjs';
import { M, metinSec, bavulOzeti } from './metin.js';

// Giriş, döngü ve kayıt sabitleri. Hiçbiri görsel geçiş süresi ya da eğrisi değildir.
// Bu dosyada başka sayı sabiti yoktur. Liste test/tokenlar.test.mjs içinde sayılıdır.
const SABIT = Object.freeze({
  nisanAdimi: 4, // ok tuşu nişanı bu kadar kaydırır, dünya birimi
  nisanInceAdim: 1, // Shift ile ince ayar, dünya birimi. Izgara daha genişse ızgara kadar kayar.
  birakmaPayi: 4, // bavul tabanının altındaki bırakma payı, dünya birimi
  yanPay: 12, // bavulun yanındaki bırakma payı, dünya birimi
  disSayisi: 16, // fermuar boyunca diş sesi sayısı
  fermuarTamam: 0.97, // kol bu orana gelince çekme tamam sayılır
  olcerEnCok: 125, // gerilim ölçerinin en yüksek değeri, yüzde
  yuzde: 100,
  msSaniye: 1000, // milisaniyeyi fizik saniyesine çevirir
  kareEnCokMs: 1000, // fizik döngüsü: tek karede işlenen en uzun süre
  arkaPlanSn: 0.5, // fizik döngüsü: sekme arkada kaldıysa sonuç hemen hesaplanır
  kareEnCokAdim: 60, // fizik döngüsü: tek karede en çok adım
  enIyiSiniri: 40, // saklanan en iyi sonuç sayısı
  hesapButcesiMs: 5, // aralık ve hedef hesabına bir karede ayrılan pay. Ekran donmasın diye.
  hedefSayisi: 3, // bir sıradaki hedef katmanı sayısı
  yumusakSinir: 0.3 // sertliği bunun altındaki eşya yumuşak sayılır
});

// Görsel geçişlerin süresi ve eğrisi merkezi hareket sisteminden gelir.
const H = hareketOlustur();

// Geçiş olmayan süreler, dokunma ölçüleri ve titreşim desenleri. Hepsi css/tokenlar.css içinden okunur.
const ayar = {
  patlama: 0,
  ciftKoruma: 0,
  sadeSacilma: 0,
  puanArtis: 0,
  kolYaricap: 0,
  kolOluBolge: 0,
  sarsinti: 0,
  titresim: {}
};

const $ = (id) => document.getElementById(id);
const sahneEl = $('sahne');
const bolgeEl = $('bolge');
const el = {
  puan: $('puan'),
  puanArtis: $('puan-artis'),
  puanAlt: $('puan-alt'),
  turBilgi: $('tur-bilgi'),
  olcer: $('gerilim-olcer'),
  menuDugme: $('btn-menu'),
  menu: $('menu'),
  ses: $('btn-ses'),
  titresim: $('btn-titresim'),
  titresimAlt: $('titresim-alt'),
  nasil: $('btn-nasil'),
  nasilListe: $('nasil-liste'),
  menuKapat: $('btn-menu-kapat'),
  yeni: $('btn-yeni'),
  daha: $('btn-daha'),
  dahaAlt: $('daha-alt'),
  fermuar: $('btn-fermuar'),
  geri: $('btn-geri'),
  geriAlt: $('geri-alt'),
  mesaj: $('sahne-mesaj'),
  ipucu: $('ipucu'),
  ipucuMetin: $('ipucu-metin'),
  ipucuKapat: $('btn-ipucu-kapat'),
  sonuc: $('sonuc'),
  sonucBaslik: $('sonuc-baslik'),
  sonucNeden: $('sonuc-neden'),
  sonucPuan: $('sonuc-puan'),
  sonucCatlak: $('sonuc-catlak'),
  sonucDurma: $('sonuc-durma'),
  sonucHedef: $('sonuc-hedef'),
  sonucEnIyi: $('sonuc-eniyi'),
  sonucAyni: $('btn-sonuc-ayni'),
  sonucSira: $('btn-sonuc-sira'),
  canli: $('canli')
};

// ------------------------------------------------------------------ kayıt

// Kayıt yalnız bu cihazdadır. Okuma ve göç js/depo.js içindedir. Depo kapalıysa oyun yine açılır.
function depoOku() {
  let metin = null;
  try {
    metin = localStorage.getItem(ANAHTAR);
  } catch {
    /* depo kapalıysa oyun yeni oyuncu gibi açılır */
  }
  return depoCoz(metin);
}

function depoYaz() {
  depo.oyun = K.kaydet(durum);
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(depo));
  } catch {
    /* depo kapalıysa oyun yine çalışır */
  }
}

const depo = depoOku();
const urlTohum = new URLSearchParams(location.search).get('tohum');
const urlTohumVar = urlTohum !== null && urlTohum !== '';
const turTohumu = () => (urlTohumVar ? urlTohum : K.varsayilanTohum(depo.turNo));

// ------------------------------------------------------------------ durum

const cizim = cizimOlustur(sahneEl);
const ses = sesOlustur(depo.ses);
const titresim = titresimOlustur(depo.titresim);
const azHareketSorgu = matchMedia('(prefers-reduced-motion: reduce)');

let durum = null;
let sahne = 'oyun'; // oyun | kapaniyor | patlama | sonuc
let nisanX = K.BAVUL.genislik / 2;
let klavyeNisan = false;
let tutma = null; // { tur: 'esya' | 'fermuar', id }
let fermuarF = 0;
let fermuarAnim = null; // { gecis, bas, hedef, bitince }. gecis merkezi hareket sisteminden gelir.
let kabukGecis = null; // patlak kabuğun açılması
let kabukSuruyor = false;
let vurguGecis = null; // eşik geçilince ölçer ve kabuk vurgusu
const esnemeler = new Map(); // eşya kimliği -> { gecis, tepe }
const sekmeIzi = new Map(); // eşya kimliği -> son görülen çarpma şiddeti
let sonGeriAlma = -Infinity; // geri almadan hemen sonraki ikinci basış karar sayılmaz
let sonDis = 0;
let patlamaSayaci = 0;
let artisSayaci = 0;
let sarsinti = 0;
let kirli = true;
let birikim = 0;
let sonZaman = 0;
let sonBirakma = -Infinity; // çift dokunuş koruması için son bırakma anı
let aralikIsi = null; // sıradaki eşyanın gerilim aralığı, parça parça hesaplanır
let aralik = null; // { enAz, enCok } ya da hesap bitmediyse null
let botIsi = null; // bu sıranın hedef puanı, parça parça hesaplanır
let hedef = null; // { orta, ust, ulasilir } ya da hesap bitmediyse null
let acikIpucu = null; // görünen ipucunun adı

function tokenYenile() {
  const t = tokenOku();
  H.yenile(t);
  ses.tokenlar(t);
  ayar.patlama = t.sure('sure-patlama');
  ayar.ciftKoruma = t.sure('sure-cift-koruma');
  ayar.sadeSacilma = t.sure('sure-sade-sacilma');
  ayar.puanArtis = t.sure('sure-puan-artis');
  ayar.kolYaricap = t.uzunluk('x-kol-yaricap');
  ayar.kolOluBolge = t.uzunluk('x-kol-olu-bolge');
  ayar.sarsinti = t.sayi('x-sarsinti');
  for (const ad of ['carpma', 'esik', 'tasti', 'kapandi', 'catladi', 'patladi']) ayar.titresim[ad] = t.dizi(`titresim-${ad}`);
  ayar.titresim.carpmaSiddet = t.sayi('titresim-carpma-siddet');
}

function bildir(metin) {
  el.canli.textContent = '';
  // aynı metin art arda gelirse de okunsun
  requestAnimationFrame(() => {
    el.canli.textContent = metin;
  });
}

function yuzde(oran) {
  return Math.round(oran * SABIT.yuzde);
}

const esyaAdi = (govde) => M.esya(govde.tur);

// Tur ortasında silinen tur geri alınabilir mi? Yalnız yeni turda ilk eşya bırakılana kadar.
function geriAlinabilir() {
  return Boolean(depo.geri) && sahne === 'oyun' && durum.hamleler.length === 0;
}

function hareketiSifirla() {
  fermuarAnim = null;
  kabukGecis = null;
  kabukSuruyor = false;
  vurguGecis = null;
  esnemeler.clear();
  sekmeIzi.clear();
  sarsinti = 0;
  birikim = 0;
}

function gerilimSozu(oran) {
  return M.gerilimSozu(oran > 1 ? 'tasiyor' : oran >= K.catlamaEsigi(durum) ? 'gergin' : 'rahat');
}

// ------------------------------------------------------------------ aralık ve hedef hesabı

// Durum değişince aralık yeniden hesaplanır. Hesap döngüde, karelere bölünerek yürür.
let tahminler = null;
function tahminAl() {
  const oran = aralik && tahminler?.get(nisanX);
  return oran == null ? null : yuzde(oran);
}
function aralikYenile() {
  tahminler = null;
  aralik = null;
  aralikIsi = sahne === 'oyun' && durum.evre === 'nisan' ? K.aralikBaslat(durum) : null;
}

// Bu sıranın hedefleri. Önce cihazdaki önbelleğe bakılır. Yoksa bot arka planda oynar.
function hedefHazirla() {
  const kayitli = depo.hedefler[durum.tohum];
  if (kayitli && kayitli.kv === durum.kv) {
    hedef = kayitli;
    botIsi = null;
    return;
  }
  hedef = null;
  // Hedef yalnız güncel kurallarla oynanan tur için hesaplanır. Eski kurallarla açılan tur yalnız ilk hedefi taşır.
  botIsi = durum.kv === K.KURAL_SURUMU ? K.botBaslat(durum.tohum, durum.kv) : null;
}

function hedefTamamla() {
  hedef = K.botSonucu(botIsi);
  botIsi = null;
  hedefYaz(depo, durum.tohum, hedef, SABIT.enIyiSiniri);
  // Tur hedef hesabından önce bittiyse kazanılan hedef şimdi yazılır.
  if (durum.sonuc && !durum.sonuc.patladi) enIyiYaz(depo, durum.tohum, durum.sonuc, K.hedefSayisi(durum.sonuc, hedef), durum.kv, SABIT.enIyiSiniri);
  depoYaz();
  if (sahne === 'sonuc') sonucMetinleri();
  hudGuncelle();
}

function arkaPlanHesabi() {
  if (!aralikIsi && !botIsi) return;
  const bitis = performance.now() + SABIT.hesapButcesiMs;
  while (aralikIsi && performance.now() < bitis) {
    if (K.aralikIlerlet(aralikIsi)) {
      aralik = K.aralikSonucu(aralikIsi);
      tahminler = aralikIsi.tahminler;
      aralikIsi = null;
      hudGuncelle();
    }
  }
  while (botIsi && performance.now() < bitis) {
    if (K.botIlerlet(botIsi)) hedefTamamla();
  }
}

// ------------------------------------------------------------------ HUD

// Bu sıranın en iyi sonucu ve sıradaki hedef. Ceza ve süre yoktur.
function turBilgiMetni() {
  const kayit = depo.enIyiler[durum.tohum];
  if (!kayit) return M.hedefIlk;
  const parcalar = [M.enIyi(kayit.puan)];
  if (kayit.hedef >= SABIT.hedefSayisi) parcalar.push(M.hedefTamam);
  else if (hedef && hedef.ulasilir) parcalar.push(kayit.hedef >= 2 ? M.hedefUst(hedef.ust) : M.hedefOrta(hedef.orta));
  return parcalar.join(' ');
}

function hudGuncelle() {
  const oran = K.gerilim(durum);
  const bitti = sahne !== 'oyun';
  // Üstteki puan, fermuar şimdi çekilirse alınacak puandır. Düşen eşya oturana kadar puana ve gerilime katılmaz.
  const tahmin = K.kapanisTahmini(durum);
  if (durum.sonuc) {
    el.puan.textContent = M.puan(durum.sonuc.puan);
    el.puanAlt.textContent = '';
  } else {
    el.puan.textContent = M.puan(tahmin.puan);
    el.puanAlt.textContent = !tahmin.patlar && tahmin.dusus > 0 ? M.catlakDusus(tahmin.dusus) : '';
  }
  el.olcer.setAttribute('aria-valuenow', String(Math.min(SABIT.olcerEnCok, yuzde(oran))));
  const olcerSozu = [M.olcerSes(yuzde(oran), gerilimSozu(oran))];
  if (aralik && !bitti) olcerSozu.push(M.olcerAralik(yuzde(aralik.enAz), yuzde(aralik.enCok)));
  el.olcer.setAttribute('aria-valuetext', olcerSozu.join(' '));

  const sira = K.siradaki(durum);
  const dolu = K.doluMu(durum);
  // Taşan turda karar kalmaz. "Bir tane daha" etkin görünmez.
  const dahaKapali = bitti || !sira || dolu || K.tastiMi(durum);
  el.daha.setAttribute('aria-disabled', String(dahaKapali));
  el.dahaAlt.textContent = bitti ? '' : !sira ? M.esyaBitti : dolu ? M.yerKalmadi : M.esya(sira.tur);
  el.fermuar.setAttribute('aria-disabled', String(bitti || durum.govdeler.length === 0));
  // Sonuçta iki karar düğmesinin yerini "Aynı eşyalarla yeniden" ve "Sıradaki bavul" alır.
  const sonucta = sahne === 'sonuc';
  // Tur ortasında silinen tur geri alınabiliyorsa boş bavulda işe yaramayan fermuar düğmesinin yerinde "Geri al" durur.
  const geriVar = geriAlinabilir();
  el.daha.hidden = sonucta;
  el.fermuar.hidden = sonucta || geriVar;
  el.geri.hidden = !geriVar;
  el.geriAlt.textContent = geriVar ? M.oncekiTur(depo.geri.hamleler.length) : '';
  el.sonucAyni.hidden = !sonucta;
  // Adreste sabit tohum varsa sıradaki bavul yoktur.
  el.sonucSira.hidden = !sonucta || urlTohumVar;
  el.turBilgi.textContent = turBilgiMetni();
  ipucuGorunurluk();
  kirli = true;
}

function sesDugmesi() {
  el.ses.setAttribute('aria-pressed', String(depo.ses));
  el.ses.querySelector('.dugme-metin').textContent = M.sesDugmesi(depo.ses);
}

function titresimDugmesi() {
  const destek = titresim.yol() !== 'yok';
  el.titresim.setAttribute('aria-pressed', String(destek && depo.titresim));
  el.titresim.setAttribute('aria-disabled', String(!destek));
  el.titresim.querySelector('.dugme-metin').textContent = M.titresimDugmesi(destek && depo.titresim);
  el.titresimAlt.textContent = destek ? '' : M.titresimYok;
}

// Puan artışı kısa süre görünür. Puanın kendisi ve duyuru bunu beklemez.
function puanArtisGoster(artis) {
  el.puanArtis.textContent = M.puanArtis(artis);
  el.puanArtis.dataset.gorunur = '';
  const sayac = ++artisSayaci;
  setTimeout(() => {
    if (sayac === artisSayaci) delete el.puanArtis.dataset.gorunur;
  }, ayar.puanArtis);
}

// ------------------------------------------------------------------ ipuçları ve menü

function ipucuGorunurluk() {
  el.ipucu.hidden = !acikIpucu || sahne !== 'oyun' || !el.menu.hidden;
}

function ipucuGoster(ad, metin) {
  acikIpucu = ad;
  el.ipucuMetin.textContent = metin;
  ipucuGorunurluk();
}

// Kapanan ipucu görülmüş sayılır ve bir daha kendiliğinden gelmez.
function ipucuKapat() {
  if (!acikIpucu) return;
  if (acikIpucu in M.ipucu) depo.ipucu[acikIpucu] = true;
  const odakta = document.activeElement === el.ipucuKapat;
  acikIpucu = null;
  ipucuGorunurluk();
  if (odakta) sahneEl.focus({ preventScroll: true });
}

// Duruma uyan ve henüz görülmemiş ipucunu açar. Oyunu durdurmaz. Dönen metin duyuruya eklenir.
function ipucuSec() {
  if (sahne !== 'oyun') return '';
  const g = depo.ipucu;
  const adet = durum.govdeler.length;
  const sira = K.siradaki(durum);
  let ad = null;
  if (adet === 0) ad = 'basla';
  else if (!g.karar) ad = 'karar';
  else if (!g.esik && K.gerilim(durum) >= K.catlamaEsigi(durum)) ad = 'esik';
  else if (!g.yumusak && sira && sira.sertlik < SABIT.yumusakSinir) ad = 'yumusak';
  else if (!g.kirilgan && sira && sira.kirilgan) ad = 'kirilgan';
  else if (!g.cizgi && K.tasmaCizgisi(durum) > 0) ad = 'cizgi';
  else if (!g.fermuar && adet >= 2) ad = 'fermuar';
  if (!ad || g[ad] || ad === acikIpucu) return '';
  ipucuKapat();
  ipucuGoster(ad, M.ipucu[ad]);
  return M.ipucu[ad];
}

function menuAc() {
  el.menu.hidden = false;
  el.menuDugme.setAttribute('aria-expanded', 'true');
  ipucuGorunurluk();
  el.ses.focus({ preventScroll: true });
  if ('kayar' in document.documentElement.dataset) el.menu.scrollIntoView({ block: 'nearest' });
}

function menuKapat(odakDon) {
  if (el.menu.hidden) return;
  const odakIcinde = el.menu.contains(document.activeElement);
  el.menu.hidden = true;
  el.menuDugme.setAttribute('aria-expanded', 'false');
  ipucuGorunurluk();
  if (odakDon && odakIcinde) el.menuDugme.focus({ preventScroll: true });
}

// "Nasıl oynanır" listeyi açar ve ipuçlarını yeniden kurar. İpuçları oyunda sırası gelince yine görünür.
function nasilEylem() {
  const acik = el.nasil.getAttribute('aria-expanded') === 'true';
  if (!acik && el.nasilListe.childElementCount === 0) {
    el.nasilListe.replaceChildren(
      ...[...M.nasilListe, M.nasilAcildi].map((metin) => {
        const li = document.createElement('li');
        li.dataset.metin = '';
        li.textContent = metin;
        return li;
      })
    );
  }
  el.nasilListe.hidden = acik;
  el.nasil.setAttribute('aria-expanded', String(!acik));
  if (!acik) {
    for (const ad of Object.keys(depo.ipucu)) delete depo.ipucu[ad];
    depoYaz();
    bildir([...M.nasilListe, M.nasilAcildi].join(' '));
  }
}

// ------------------------------------------------------------------ eylemler

function birakEylem() {
  if (sahne !== 'oyun') return;
  // Çift dokunuş ya da çift Boşluk ikinci eşyayı kazayla bırakmaz.
  const simdi = performance.now();
  if (simdi - sonBirakma < ayar.ciftKoruma || simdi - sonGeriAlma < ayar.ciftKoruma) return;
  if (durum.evre === 'dusuyor') {
    K.oturt(durum);
    oturunca(false);
    if (sahne !== 'oyun') return; // oturan eşya bavulu taşırdı
  }
  const sira = K.siradaki(durum);
  if (!sira) {
    bildir(M.duyuruEsyaBitti);
    return;
  }
  if (!K.birak(durum, nisanX)) {
    bildir(M.duyuruYerKalmadi);
    return;
  }
  sonBirakma = simdi;
  if (durum.hamleler.length === 1) window.KG?.begin('bir-corap-daha');
  depo.geri = null; // yeni turda ilk eşya bırakıldı. Silinen tur artık geri gelmez.
  nisanX = K.nisanSinirla(durum, nisanX);
  aralikYenile();
  ipucuKapat();
  depoYaz();
  hudGuncelle();
}

function oturunca(duyur = true) {
  const son = durum.govdeler[durum.govdeler.length - 1];
  const oran = K.gerilim(durum);
  nisanX = K.nisanSinirla(durum, nisanX);
  aralikYenile();
  if (K.tastiMi(durum)) {
    // Taşan turda karar kalmaz. Fermuar kendiliğinden zorlanır, ek dokunuş gerekmez.
    hudGuncelle();
    if (son) bildir(M.duyuruTasti(esyaAdi(son)));
    fermuarEylem(false, true);
    return;
  }
  hudGuncelle();
  const ipucuMetni = ipucuSec();
  if (!duyur || !son) return;
  const sira = K.siradaki(durum);
  const tahmin = K.kapanisTahmini(durum);
  const parcalar = [M.duyuruYerlesti(esyaAdi(son), yuzde(oran))];
  parcalar.push(tahmin.dusus > 0 ? M.duyuruCatlar(tahmin.puan) : M.duyuruPuan(tahmin.puan));
  if (sira && !K.doluMu(durum)) parcalar.push(M.duyuruSiradaki(M.esya(sira.tur)));
  if (ipucuMetni) parcalar.push(ipucuMetni);
  bildir(parcalar.join(' '));
}

// otomatik: bavul taştığı için fermuarı oyun çeker. Oyuncunun kararı değildir, geri alma koruması uygulanmaz.
function fermuarEylem(suruklendi, otomatik = false) {
  if (sahne !== 'oyun') return;
  if (!otomatik && performance.now() - sonGeriAlma < ayar.ciftKoruma) return;
  if (durum.evre === 'dusuyor') {
    K.oturt(durum);
    oturunca(false);
    if (sahne !== 'oyun') return; // oturan eşya bavulu taşırdı, fermuar zaten zorlandı
  }
  if (durum.govdeler.length === 0) {
    bildir(M.duyuruOnceEsya);
    return;
  }
  const sinir = K.fermuarSiniri(durum);
  const sonuc = K.fermuarCek(durum);
  if (!sonuc) return;
  if (window.KG) {
    const slug = 'bir-corap-daha';
    const context = `Bavul ${durum.tohum} · ${durum.kv}`;
    const onceki = window.KG.get?.(slug)?.runs?.findLast(t => t.context === context);
    window.KG.finish({ slug, context, ...bavulOzeti(durum, K, otomatik, onceki) });
  }
  // Sonuç hemen kesinleşir ve kaydedilir. Animasyon yalnız görüntüdür.
  // En iyi sonuç bu eşya sırasına aittir. Patlayan turun teselli puanı en iyi sonuç sayılmaz.
  const kayitli = depo.enIyiler[durum.tohum] || null;
  depo.onceki = kayitli ? kayitli.puan : null;
  if (!sonuc.patladi) enIyiYaz(depo, durum.tohum, sonuc, K.hedefSayisi(sonuc, hedef), durum.kv, SABIT.enIyiSiniri);
  depoYaz();
  tutma = null;
  aralikIsi = null;
  aralik = null;
  // Tur bitti. Son eşyanın puan artışı sonuç puanının yanında kalmaz.
  artisSayaci += 1;
  delete el.puanArtis.dataset.gorunur;
  sahne = 'kapaniyor';
  hudGuncelle();
  const bitince = () => {
    if (sonuc.patladi) patlamaBaslat();
    else sonucGoster(true);
  };
  const simdi = performance.now();
  if (suruklendi || azHareketSorgu.matches) {
    fermuarF = sinir;
    fermuarAnim = null;
    if (sonuc.patladi && !azHareketSorgu.matches) {
      // fermuar zorlanır: kısa bir sarsıntı, sonra patlama
      sarsinti = ayar.sarsinti;
      fermuarAnim = { gecis: H.baslat('zorlanma', simdi), bas: sinir, hedef: sinir, bitince };
    } else {
      bitince();
    }
  } else {
    if (sonuc.patladi) sarsinti = ayar.sarsinti;
    fermuarAnim = { gecis: H.baslat('kapanis', simdi), bas: fermuarF, hedef: sinir, bitince };
  }
}

function patlamaBaslat() {
  sahne = 'patlama';
  sarsinti = 0;
  fermuarF = 0;
  const s = durum.sonuc;
  el.mesaj.textContent = nedenMetni(s);
  el.mesaj.hidden = false;
  // Tam sonuç panel açılınca duyurulur. Burada yalnız olay söylenir.
  bildir(M.duyuruPatladi);
  // Kabuk token süresi ve varsayılan eğriyle açılır. Hareket azaltmada doğrudan son halinde görünür.
  kabukGecis = H.baslat('kabuk', performance.now(), azHareketSorgu.matches);
  kabukSuruyor = true;
  if (azHareketSorgu.matches) {
    // sade saçılma: eşyalar tek karede hafifçe dağılmış görünür
    const adim = Math.round(ayar.sadeSacilma / SABIT.msSaniye / K.ADIM);
    for (let i = 0; i < adim; i++) K.adimla(durum);
    durum.sacilmaAdimi = K.SACILMA_ADIM;
  }
  const sayac = ++patlamaSayaci;
  // Hareket azaltmada gösterilecek sahne yoktur: sonuç, duyuru ve odak hemen gelir.
  // Normal harekette patlama sahnesi tasarım gereği görünür kalır (README: "Kayıp sahnesi").
  if (azHareketSorgu.matches) { sonucGoster(true); kirli = true; return; }
  setTimeout(() => {
    if (sayac === patlamaSayaci && sahne === 'patlama') sonucGoster(true);
  }, ayar.patlama);
  kirli = true;
}

function nedenMetni(s) {
  const govde = durum.govdeler[s.tasiranId];
  return M.neden(govde ? esyaAdi(govde) : s.tasiran, s.fazla);
}

// Çatlak satırları. Eşya adı metin modülünden gelir.
function catlakMetinleri(s) {
  const catlayan = durum.govdeler.filter((g) => g.catlak);
  return s.catlaklar.map((c, i) => M.catlak(catlayan[i] ? esyaAdi(catlayan[i]) : c.ad, c.tam, c.dusuk));
}

// Bu turda fermuar en iyi ne zaman çekilirdi? Oyuncunun kendi hamlelerinden hesaplanır.
function durmaMetni(s) {
  const enIyi = K.enIyiDurma(durum);
  if (!enIyi) return '';
  return !s.patladi && enIyi.esya === s.esyaSayisi ? M.durmaIyi(enIyi.esya, enIyi.puan) : M.durmaGec(enIyi.esya, enIyi.puan);
}

// Bu turda kazanılan hedefler ve sıradaki hedef. Patlayan turda hedef satırı yoktur.
function hedefMetni(s) {
  if (s.patladi) return '';
  const kac = K.hedefSayisi(s, hedef);
  const parcalar = [M.sonucHedef(kac)];
  if (hedef && hedef.ulasilir) {
    if (kac === 1) parcalar.push(M.sonucSiradakiOrta(hedef.orta));
    else if (kac === 2) parcalar.push(M.sonucSiradakiUst(hedef.ust));
  }
  return parcalar.join(' ');
}

// Bu eşya sırasındaki en iyi sonuçla karşılaştırma. Teselli puanı karşılaştırılmaz.
function enIyiMetni(s) {
  const kayitli = depo.enIyiler[durum.tohum] || null;
  if (s.patladi) return kayitli ? M.enIyiSonuc(kayitli.puan) : M.enIyiYok;
  const onceki = depo.onceki;
  if (onceki === null) return M.enIyiIlk;
  if (s.puan > onceki) return M.enIyiYeni(onceki);
  return M.enIyiSonuc(kayitli ? kayitli.puan : onceki);
}

// Panelde yazan her bilgi ekran okuyucuya da gider. Kazançta da kayıpta da.
function sonucDuyurusu(s) {
  const parcalar = s.patladi
    ? [M.sonucPatladi, nedenMetni(s), M.duyuruTeselli(s.puan)]
    : [M.sonucKapandi, M.duyuruSonucPuan(s.puan), ...catlakMetinleri(s)];
  parcalar.push(durmaMetni(s), hedefMetni(s), enIyiMetni(s));
  return parcalar.filter(Boolean).join(' ');
}

function sonucMetinleri() {
  const s = durum.sonuc;
  el.sonucBaslik.textContent = s.patladi ? M.sonucPatladi : M.sonucKapandi;
  el.sonucNeden.hidden = !s.patladi;
  el.sonucNeden.textContent = s.patladi ? nedenMetni(s) : '';
  el.sonucPuan.textContent = s.patladi ? M.sonucTeselli(s.puan) : M.sonucPuan(s.puan);
  el.sonucCatlak.replaceChildren(
    ...catlakMetinleri(s).map((metin) => {
      const li = document.createElement('li');
      li.dataset.metin = '';
      li.textContent = metin;
      return li;
    })
  );
  el.sonucCatlak.hidden = s.catlaklar.length === 0;
  const durma = durmaMetni(s);
  el.sonucDurma.textContent = durma;
  el.sonucDurma.hidden = !durma;
  const hedefSatiri = hedefMetni(s);
  el.sonucHedef.textContent = hedefSatiri;
  el.sonucHedef.hidden = !hedefSatiri;
  el.sonucEnIyi.textContent = enIyiMetni(s);
}

function sonucGoster(odakla) {
  const s = durum.sonuc;
  sahne = 'sonuc';
  el.mesaj.hidden = true;
  menuKapat(false);
  sonucMetinleri();
  el.sonuc.hidden = false;
  hudGuncelle();
  yerlesimYenile();
  if (odakla) {
    el.sonucAyni.focus({ preventScroll: true });
    // Büyük metinde sayfa kayıyorsa sonuç görünür yere gelir.
    if ('kayar' in document.documentElement.dataset) el.sonuc.scrollIntoView({ block: 'nearest' });
    bildir(sonucDuyurusu(s));
  }
}

// siradaki: biten turdan sonra sıradaki bavula geçer. Yoksa aynı eşya sırası baştan açılır.
function yeniTurEylem(siradaki = false) {
  patlamaSayaci += 1;
  const odakSonucta = document.activeElement === el.sonucAyni || document.activeElement === el.sonucSira;
  // Sıradaki tohuma yalnız biten turdan sonra ve yalnız oyuncu isterse geçilir.
  // Tur ortasında sıfırlama aynı eşya sırasını yeniden açar. Yanlış dokunuş sırayı yakmaz.
  const bitmisti = Boolean(durum && durum.sonuc);
  const ilerle = siradaki && bitmisti && !urlTohumVar;
  if (ilerle) depo.turNo += 1;
  // Tur ortasında silinen tur saklanır. Yanlış basış tek adımda geri alınır.
  // Boş bavulda yeniden basmak eldeki geri alma kaydını silmez.
  if (bitmisti) depo.geri = null;
  else if (durum && durum.hamleler.length > 0) depo.geri = K.kaydet(durum);
  durum = K.yeniTur(turTohumu());
  sonBirakma = -Infinity;
  sonGeriAlma = -Infinity;
  sahne = 'oyun';
  tutma = null;
  fermuarF = 0;
  acikIpucu = null;
  hareketiSifirla();
  nisanX = K.nisanSinirla(durum, K.BAVUL.genislik / 2);
  el.sonuc.hidden = true;
  el.mesaj.hidden = true;
  artisSayaci += 1;
  delete el.puanArtis.dataset.gorunur;
  yerlesimYenile();
  depo.onceki = null;
  hedefHazirla();
  aralikYenile();
  depoYaz();
  hudGuncelle();
  if (odakSonucta) sahneEl.focus({ preventScroll: true });
  const sira = K.siradaki(durum);
  const parcalar = [ilerle ? M.duyuruSiradakiBavul : bitmisti ? M.duyuruYeniTur : M.duyuruBastan];
  if (geriAlinabilir()) parcalar.push(M.duyuruGeriYolu(depo.geri.hamleler.length));
  parcalar.push(M.duyuruIlkEsya(M.esya(sira.tur)));
  // Bu sıranın en iyi sonucu ve sıradaki hedef ekran okuyucuya da söylenir.
  parcalar.push(turBilgiMetni());
  const ipucuMetni = ipucuSec();
  if (ipucuMetni) parcalar.push(ipucuMetni);
  bildir(parcalar.join(' '));
}

function geriAlEylem() {
  if (!geriAlinabilir()) return;
  const eski = depo.geri.tohum === turTohumu() ? K.yukle(depo.geri) : null;
  depo.geri = null;
  if (!eski || eski.sonuc) {
    depoYaz();
    hudGuncelle();
    bildir(M.duyuruGeriOlmadi);
    return;
  }
  const odakGeride = document.activeElement === el.geri;
  durum = eski;
  tutma = null;
  fermuarF = 0;
  acikIpucu = null;
  hareketiSifirla();
  sonBirakma = -Infinity;
  sonGeriAlma = performance.now();
  nisanX = K.nisanSinirla(durum, K.BAVUL.genislik / 2);
  hedefHazirla();
  aralikYenile();
  depoYaz();
  hudGuncelle();
  // Düğme kaybolur. Odak sahneye gider. İkinci Enter fermuarı çekmez.
  if (odakGeride) sahneEl.focus({ preventScroll: true });
  bildir(M.duyuruGeriGeldi(durum.govdeler.length, yuzde(K.gerilim(durum))));
}

function tutmayiBirak(iptal) {
  if (!tutma) return;
  const t = tutma;
  tutma = null;
  try {
    sahneEl.releasePointerCapture(t.id);
  } catch {
    /* yakalama zaten bitmiş olabilir */
  }
  if (t.tur === 'fermuar' && sahne === 'oyun') {
    // vazgeçildi: fermuar geri açılır, hamle sayılmaz
    fermuarAnim = { gecis: H.baslat('geri', performance.now(), azHareketSorgu.matches), bas: fermuarF, hedef: 0, bitince: null };
  }
  if (iptal && t.tur === 'esya') bildir(M.duyuruElde);
  kirli = true;
}

// ------------------------------------------------------------------ işaretçi

function olayKonumu(olay) {
  return cizim.ekrandanDunyaya(olay.clientX, olay.clientY);
}

sahneEl.addEventListener('pointerdown', (olay) => {
  if (olay.pointerType === 'mouse' && olay.button !== 0) return;
  if (!el.menu.hidden) {
    // Menü açıkken oyun alanına dokunmak yalnız menüyü kapatır. Eşya bırakmaz.
    menuKapat(false);
    return;
  }
  if (sahne !== 'oyun' || tutma) return;
  ses.hazirla();
  klavyeNisan = false;
  const kol = cizim.fermuarKolu(fermuarF);
  const kolUzak = Math.hypot(olay.clientX - kol.x, olay.clientY - kol.y);
  const p = olayKonumu(olay);
  const kolEtkin = durum.govdeler.length > 0;
  if (kolEtkin && kolUzak <= ayar.kolYaricap) {
    tutma = { tur: 'fermuar', id: olay.pointerId };
    fermuarAnim = null;
  } else if (kolEtkin && kolUzak <= ayar.kolOluBolge) {
    // Kolu az farkla ıskalayan dokunuş eşya bırakmaz. "Dur" niyeti "bir tane daha" olmaz.
    return;
  } else if (K.siradaki(durum) && !K.doluMu(durum) && p.y < K.BAVUL.derinlik + SABIT.birakmaPayi) {
    tutma = { tur: 'esya', id: olay.pointerId };
    nisanX = K.nisanSinirla(durum, p.x);
  } else {
    return;
  }
  try {
    sahneEl.setPointerCapture(olay.pointerId);
  } catch {
    /* yakalama desteklenmiyorsa sürükleme yine çalışır */
  }
  // Sahneyle oynayan kişi klavyeye geçince F ve R hazır olsun. Odak göstergesi yalnız klavye modunda görünür.
  if (document.activeElement !== sahneEl) sahneEl.focus({ preventScroll: true });
  olay.preventDefault();
  kirli = true;
});

sahneEl.addEventListener('pointermove', (olay) => {
  if (!tutma || olay.pointerId !== tutma.id) return;
  const p = olayKonumu(olay);
  if (tutma.tur === 'esya') {
    nisanX = K.nisanSinirla(durum, p.x);
  } else {
    const f = Math.max(0, Math.min(1, (p.x - FERMUAR_BAS) / FERMUAR_YOL));
    const sinir = K.fermuarSiniri(durum);
    if (Math.floor(f * SABIT.disSayisi) !== sonDis) {
      sonDis = Math.floor(f * SABIT.disSayisi);
      ses.olay({ tur: 'dis', f });
    }
    if (f >= Math.min(sinir, SABIT.fermuarTamam)) {
      fermuarF = sinir;
      fermuarEylem(true);
    } else {
      fermuarF = f;
    }
  }
  kirli = true;
});

sahneEl.addEventListener('pointerup', (olay) => {
  if (!tutma || olay.pointerId !== tutma.id) return;
  const p = olayKonumu(olay);
  if (tutma.tur === 'esya') {
    // Bavulun altına ya da dünyanın dışına sürükleyip bırakmak vazgeçmektir.
    const icinde = p.y < K.BAVUL.derinlik + SABIT.birakmaPayi && p.x > -SABIT.yanPay && p.x < K.BAVUL.genislik + SABIT.yanPay;
    tutmayiBirak(!icinde);
    if (icinde) birakEylem();
  } else {
    tutmayiBirak(false);
  }
});

sahneEl.addEventListener('pointercancel', (olay) => {
  if (tutma && olay.pointerId === tutma.id) tutmayiBirak(true);
});

sahneEl.addEventListener('contextmenu', (olay) => olay.preventDefault());

// ------------------------------------------------------------------ klavye

addEventListener('keydown', (olay) => {
  if (olay.ctrlKey || olay.metaKey || olay.altKey) return;
  // Menü açıkken oyun tuşları çalışmaz. Ok tuşları ve Boşluk menüyü kaydırır, eşya bırakmaz.
  if (!el.menu.hidden && olay.key !== 'Escape') return;
  const dugmede = olay.target instanceof HTMLElement && olay.target.closest('button');
  // Tek harfli kısayollar (F ve R) yalnız sahne odaktayken çalışır. WCAG 2.1.4.
  // Sesle yazan ya da başka bir düğmede duran kişi turu yanlışlıkla bitirmez ve silmez.
  const sahnede = document.activeElement === sahneEl;
  if (olay.key === 'ArrowLeft' || olay.key === 'ArrowRight') {
    if (sahne !== 'oyun' || !K.siradaki(durum)) return;
    olay.preventDefault();
    const adim = Math.max(olay.shiftKey ? SABIT.nisanInceAdim : SABIT.nisanAdimi, K.izgara(durum));
    nisanX = K.nisanSinirla(durum, nisanX + (olay.key === 'ArrowLeft' ? -adim : adim));
    if (tahminAl() != null) bildir(M.siradaki + ' ' + M.olcerYazi(tahminAl(), gerilimSozu(tahminler.get(nisanX))));
    klavyeNisan = true;
    kirli = true;
  } else if (olay.key === ' ' || olay.code === 'Space') {
    if (dugmede) return; // düğmenin kendi işi çalışır
    olay.preventDefault();
    if (!olay.repeat) {
      ses.hazirla();
      klavyeNisan = true;
      birakEylem();
    }
  } else if (olay.key === 'f' || olay.key === 'F') {
    if (!sahnede || olay.repeat) return;
    olay.preventDefault();
    ses.hazirla();
    fermuarEylem(false);
  } else if (olay.key === 'r' || olay.key === 'R') {
    if (!sahnede || olay.repeat) return;
    olay.preventDefault();
    yeniTurEylem(false);
  } else if (olay.key === 'Escape') {
    // Escape sırayla: tutulan eşyadan vazgeçer, menüyü kapatır, ipucunu kapatır.
    if (tutma) tutmayiBirak(true);
    else if (!el.menu.hidden) menuKapat(true);
    else if (acikIpucu) {
      ipucuKapat();
      depoYaz();
    }
  }
});

function dugme(dugmeEl, is) {
  dugmeEl.addEventListener('click', () => {
    if (dugmeEl.getAttribute('aria-disabled') === 'true') return;
    ses.hazirla();
    is();
  });
}

dugme(el.daha, birakEylem);
dugme(el.fermuar, () => fermuarEylem(false));
dugme(el.yeni, () => yeniTurEylem(false));
dugme(el.geri, geriAlEylem);
dugme(el.sonucAyni, () => yeniTurEylem(false));
dugme(el.sonucSira, () => yeniTurEylem(true));
dugme(el.menuDugme, () => (el.menu.hidden ? menuAc() : menuKapat(true)));
dugme(el.menuKapat, () => menuKapat(true));
dugme(el.nasil, nasilEylem);
dugme(el.ipucuKapat, () => {
  ipucuKapat();
  depoYaz();
});
dugme(el.ses, () => {
  depo.ses = !depo.ses;
  ses.ayar.acik = depo.ses;
  sesDugmesi();
  depoYaz();
  if (depo.ses) ses.olay({ tur: 'birak' });
});
dugme(el.titresim, () => {
  depo.titresim = !depo.titresim;
  titresim.ayar.acik = depo.titresim;
  titresimDugmesi();
  depoYaz();
  if (depo.titresim) titresim.titret(ayar.titresim.kapandi);
});

// ------------------------------------------------------------------ döngü

function guvenliUst() {
  // Taşıran eşya mesaj kutusunun ya da sonuç panelinin altında çizilir.
  const kutu = !el.mesaj.hidden ? el.mesaj : !el.sonuc.hidden ? el.sonuc : null;
  return kutu ? kutu.getBoundingClientRect().bottom : null;
}

function yerlesimYenile() {
  // Sayfa dikey kayıyorsa (büyük metin) oyun alanı parmakla kaydırmaya izin verir.
  const kokEl = document.documentElement;
  const kayar = kokEl.scrollHeight > kokEl.clientHeight + 1;
  if (kayar && !('kayar' in kokEl.dataset)) kokEl.dataset.kayar = '';
  else if (!kayar && 'kayar' in kokEl.dataset) delete kokEl.dataset.kayar;
  tokenYenile();
  cizim.tokenlariOku();
  let kutu = bolgeEl.getBoundingClientRect();
  // Büyük metinde sonuç paneli oyun alanını uzatır. Bavul panelin altında kalan alana çizilir.
  if (kayar && !el.sonuc.hidden) {
    const ust = el.sonuc.getBoundingClientRect().bottom;
    if (ust < kutu.bottom) kutu = { left: kutu.left, top: ust, width: kutu.width, height: kutu.bottom - ust };
  }
  cizim.yerlesim(kutu);
  kirli = true;
}

// Kural olayları: ses, titreşim ve görsel vurgu birlikte gelir. Değer ve duyuru bunları beklemez.
function olayIsle(o, simdi) {
  if (o.tur === 'oturdu') {
    ses.olay({ ...o, gergin: o.oran >= K.catlamaEsigi(durum) && o.oran <= 1 });
    if (o.artis > 0) puanArtisGoster(o.artis);
    return;
  }
  ses.olay(o);
  if (o.tur === 'carpma') titresim.titret((ayar.titresim.carpma[0] || 0) + Math.round(o.siddet * ayar.titresim.carpmaSiddet));
  else if (ayar.titresim[o.tur]) titresim.titret(ayar.titresim[o.tur]);
  // Eşik geçildi: ölçer ve kabuk kısa süre parlar. Hareket azaltmada geçiş hemen biter.
  if (o.tur === 'esik') vurguGecis = H.baslat('vurgu', simdi, azHareketSorgu.matches);
}

// Çarpma esnemesi: fizik yalnız çarpma şiddetini verir. Görsel toparlanma merkezi geçişle yürür.
function esnemeIzle(simdi) {
  for (const b of durum.govdeler) {
    const onceki = sekmeIzi.get(b.id) || 0;
    if (b.sekme > onceki && !azHareketSorgu.matches) esnemeler.set(b.id, { gecis: H.baslat('esneme', simdi), tepe: b.sekme });
    sekmeIzi.set(b.id, b.sekme);
  }
  for (const [id, e] of esnemeler) if (H.bitti(e.gecis, simdi)) esnemeler.delete(id);
  if (esnemeler.size > 0) kirli = true;
}

function esnemeDegerleri(simdi) {
  const degerler = new Map();
  for (const [id, e] of esnemeler) degerler.set(id, e.tepe * (1 - H.ilerleme(e.gecis, simdi)));
  return degerler;
}

function kare(simdi) {
  // Buradaki sınırlar fizik döngüsünün korumasıdır. Görsel geçiş değildir.
  const gecen = Math.min(SABIT.kareEnCokMs, simdi - (sonZaman || simdi));
  sonZaman = simdi;

  const dusuyor = sahne === 'oyun' && durum.evre === 'dusuyor';
  const saciliyor = sahne === 'patlama' && durum.sacilmaAdimi < K.SACILMA_ADIM;
  if (dusuyor || saciliyor) {
    birikim += gecen / SABIT.msSaniye;
    if (birikim > SABIT.arkaPlanSn && dusuyor) {
      K.oturt(durum); // sekme arkada kaldıysa sonucu hemen hesapla
      birikim = 0;
    }
    let sayac = 0;
    while (birikim >= K.ADIM && sayac++ < SABIT.kareEnCokAdim) {
      birikim -= K.ADIM;
      if (!K.adimla(durum)) break;
      if (dusuyor && durum.evre !== 'dusuyor') break;
    }
    if (dusuyor && durum.evre === 'nisan') {
      birikim = 0;
      oturunca(true);
    }
    kirli = true;
  } else {
    birikim = 0;
  }

  if (durum.olaylar.length) {
    for (const o of durum.olaylar) olayIsle(o, simdi);
    durum.olaylar.length = 0;
  }

  esnemeIzle(simdi);

  if (fermuarAnim) {
    const a = fermuarAnim;
    fermuarF = H.arasi(a.gecis, simdi, a.bas, a.hedef);
    if (H.bitti(a.gecis, simdi)) {
      fermuarAnim = null;
      fermuarF = a.hedef;
      if (a.bitince) a.bitince();
    }
    kirli = true;
  }

  if (kabukGecis && kabukSuruyor) {
    // Geçiş bitince son kare de çizilir.
    kabukSuruyor = !H.bitti(kabukGecis, simdi);
    kirli = true;
  }

  if (vurguGecis) {
    if (H.bitti(vurguGecis, simdi)) vurguGecis = null;
    kirli = true;
  }

  if (kirli || sarsinti > 0) {
    kirli = false;
    cizim.ciz({
      durum,
      sahne,
      nisanX,
      klavyeNisan,
      tutulan: tutma ? tutma.tur : null,
      fermuarF: durum.evre === 'kapandi' && sahne === 'sonuc' ? 1 : fermuarF,
      azHareket: azHareketSorgu.matches,
      guvenliUst: durum.evre === 'patladi' ? guvenliUst() : null,
      tahmin: tahminAl(),
      aralik: durum.evre === 'nisan' ? aralik : null,
      gecis: {
        kabuk: kabukGecis ? H.ilerleme(kabukGecis, simdi) : 1, // yeniden açılan patlak tur son halinde görünür
        vurgu: vurguGecis ? H.ilerleme(vurguGecis, simdi) : 1,
        sarsintiFaz: H.faz('sarsinti', simdi)
      },
      esneme: esnemeDegerleri(simdi),
      sarsinti: azHareketSorgu.matches ? 0 : sarsinti
    });
  }
  // Çizimden sonra kalan zamanda aralık ve hedef hesabı yürür.
  arkaPlanHesabi();
  requestAnimationFrame(kare);
}

// ------------------------------------------------------------------ başlangıç

// index.html içindeki sabit metinler metin modülünden yerleşir.
function metinleriYerlestir() {
  for (const e of document.querySelectorAll('[data-m]')) e.textContent = M.duz[e.dataset.m];
  for (const e of document.querySelectorAll('[data-m-etiket]')) e.setAttribute('aria-label', M.duz[e.dataset.mEtiket]);
  document.title = M.duz.baslik;
}

function basla() {
  tokenYenile();
  metinleriYerlestir();
  const kayitVar = Boolean(depo.oyun) && depo.oyun.tohum === turTohumu();
  const kayit = kayitVar ? K.yukle(depo.oyun) : null;
  // Kaydı olan yarım tur açılamadıysa oyuncuya söylenir ve aynı sıra baştan açılır.
  const acilamadi = kayitVar && !kayit && Array.isArray(depo.oyun.hamleler) && depo.oyun.hamleler.length > 0;
  durum = kayit || K.yeniTur(turTohumu());
  if (depo.geri && (depo.geri.tohum !== turTohumu() || durum.hamleler.length > 0)) depo.geri = null;
  nisanX = K.nisanSinirla(durum, K.BAVUL.genislik / 2);
  sesDugmesi();
  titresimDugmesi();
  hedefHazirla();
  if (durum.sonuc) {
    // Biten tur yeniden açılırsa sonuç doğrudan görünür. Sahne yeniden oynatılmaz.
    fermuarF = durum.sonuc.patladi ? 0 : 1;
    depoYaz(); // eski şemadaki kayıt açılışta güncel şemaya yazılır
    sonucGoster(false);
  } else {
    depoYaz();
    aralikYenile();
    hudGuncelle();
    if (K.tastiMi(durum)) {
      // Eski kayıtta bavul taşmış ama fermuar çekilmemiş olabilir. Karar kalmadığı için tur burada biter.
      fermuarEylem(false, true);
    } else if (acilamadi) {
      ipucuGoster('bilgi', M.kayitAcilamadi);
      bildir(M.kayitAcilamadi);
    } else {
      const ipucuMetni = ipucuSec();
      if (ipucuMetni) bildir(ipucuMetni);
    }
  }
  yerlesimYenile();
  new ResizeObserver(yerlesimYenile).observe(bolgeEl);
  addEventListener('resize', yerlesimYenile);
  addEventListener('scroll', yerlesimYenile, { passive: true });
  azHareketSorgu.addEventListener('change', () => {
    kirli = true;
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(yerlesimYenile);
  requestAnimationFrame(kare);
}

// Otomatik test ve hata ayıklama için salt okunur pencere.
window.__BCD__ = {
  durum: () => ({
    tohum: durum.tohum,
    kv: durum.kv,
    evre: durum.evre,
    sahne,
    sira: [...durum.sira],
    sayac: durum.sayac,
    esyaSayisi: durum.govdeler.length,
    hamleler: [...durum.hamleler],
    oran: K.gerilim(durum),
    puan: K.toplamPuan(durum),
    sonuc: durum.sonuc ? { ...durum.sonuc } : null,
    nisanX,
    fermuarF,
    tutulan: tutma ? tutma.tur : null,
    dolu: K.doluMu(durum),
    ipucu: acikIpucu,
    aralik: aralik ? { ...aralik } : null,
    hedef: hedef ? { ...hedef } : null,
    govdeler: durum.govdeler.map((g) => ({ tur: g.tur, x: g.x, y: g.y }))
  }),
  nokta: (x, y) => cizim.dunyadanEkrana(x, y),
  kol: () => cizim.fermuarKolu(fermuarF),
  bavulKutu: () => cizim.bavulKutusu(),
  tasiran: () => cizim.tasiranKutusu(),
  esyaKutulari: () => cizim.esyaKutulari(),
  titresimYolu: () => titresim.yol(),
  gecis: () => {
    const simdi = performance.now();
    return {
      kabuk: kabukGecis ? H.ilerleme(kabukGecis, simdi) : null,
      kabukOran: kabukGecis ? H.oran(kabukGecis, simdi) : null,
      kabukSure: kabukGecis ? H.suresi(kabukGecis) : null,
      vurgu: vurguGecis ? H.ilerleme(vurguGecis, simdi) : null
    };
  },
  bolge: () => {
    const r = bolgeEl.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }
};

const dil = await dilKur({
  tabanlar: [new URL('../kabuk/diller/', import.meta.url), new URL('../diller/', import.meta.url)],
  anahtar: 'bir-corap-daha.dil'
});
const secici = dilSeciciKur($('dil'), dil);
function dilUygula() {
  metinSec(dil);
  dil.uygula();
  $('gizlilik').href = './gizlilik.html?dil=' + dil.kod;
  document.querySelector('meta[name=description]').content = dil.t('karar');
}
dilUygula();
basla();
dil.dinle(() => {
  dilUygula();
  metinleriYerlestir();
  sesDugmesi();
  titresimDugmesi();
  hudGuncelle();
  if (durum.sonuc) sonucMetinleri();
  if (acikIpucu) ipucuGoster(acikIpucu, M.ipucu[acikIpucu] || M.kayitAcilamadi);
  const satirlar = [...M.nasilListe, M.nasilAcildi];
  if (el.nasilListe.childElementCount) {
    el.nasilListe.replaceChildren(...satirlar.map((yazi) => {
      const li = document.createElement('li');
      li.textContent = yazi;
      return li;
    }));
  }
  yerlesimYenile();
});
const platform = platformKur();
platform.arkaPlanda(() => { tutmayiBirak(true); depoYaz(); });
platform.geriEkle(() => {
  if (secici.acik) secici.kapat();
  else if (!el.menu.hidden) menuKapat(true);
  else if (tutma) tutmayiBirak(true);
  else return false;
  return true;
});
document.body.dataset.hazir = '';
swKaydet();
