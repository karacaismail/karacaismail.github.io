// Bir Çorap Daha: giriş, döngü, HUD ve kayıt. Kural js/kural.js içindedir.
import './klavye.js';
import * as K from './kural.js';
import { cizimOlustur, FERMUAR_BAS, FERMUAR_YOL } from './cizim.js';
import { sesOlustur } from './ses.js';
import { tokenOku } from './tokenlar.js';
import { hareketOlustur } from './hareket.js';

const ANAHTAR = 'bir-corap-daha:v1';

// Giriş, döngü ve kayıt sabitleri. Hiçbiri görsel geçiş süresi ya da eğrisi değildir.
// Bu dosyada başka sayı sabiti yoktur. Liste test/tokenlar.test.mjs içinde sayılıdır.
const SABIT = Object.freeze({
  nisanAdimi: 4, // ok tuşu nişanı bu kadar kaydırır, dünya birimi
  nisanInceAdim: 1, // Shift ile ince ayar, dünya birimi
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
  enIyiSiniri: 40 // saklanan en iyi sonuç sayısı
});

// Görsel geçişlerin süresi ve eğrisi merkezi hareket sisteminden gelir.
const H = hareketOlustur();

// Geçiş olmayan süreler ve dokunma ölçüleri. Hepsi css/tokenlar.css içinden okunur.
const ayar = {
  patlama: 0,
  ciftKoruma: 0,
  sadeSacilma: 0,
  kolYaricap: 0,
  kolOluBolge: 0,
  sarsinti: 0
};

function tokenYenile() {
  const t = tokenOku();
  H.yenile(t);
  ayar.patlama = t.sure('sure-patlama');
  ayar.ciftKoruma = t.sure('sure-cift-koruma');
  ayar.sadeSacilma = t.sure('sure-sade-sacilma');
  ayar.kolYaricap = t.uzunluk('x-kol-yaricap');
  ayar.kolOluBolge = t.uzunluk('x-kol-olu-bolge');
  ayar.sarsinti = t.sayi('x-sarsinti');
}

const $ = (id) => document.getElementById(id);
const sahneEl = $('sahne');
const bolgeEl = $('bolge');
const el = {
  puan: $('puan'),
  puanAlt: $('puan-alt'),
  olcer: $('gerilim-olcer'),
  ses: $('btn-ses'),
  yeni: $('btn-yeni'),
  daha: $('btn-daha'),
  dahaAlt: $('daha-alt'),
  fermuar: $('btn-fermuar'),
  geri: $('btn-geri'),
  geriAlt: $('geri-alt'),
  mesaj: $('sahne-mesaj'),
  sonuc: $('sonuc'),
  sonucBaslik: $('sonuc-baslik'),
  sonucNeden: $('sonuc-neden'),
  sonucPuan: $('sonuc-puan'),
  sonucOlcum: $('sonuc-olcum'),
  sonucCatlak: $('sonuc-catlak'),
  sonucEnIyi: $('sonuc-eniyi'),
  sonucYeni: $('btn-sonuc-yeni'),
  canli: $('canli')
};

// ------------------------------------------------------------------ kayıt

// En iyi sonuç eşya sırasına (tohuma) göre ayrı tutulur. Farklı sıralar birbiriyle karşılaştırılmaz.
// Eski kayıttaki tek "enIyi" değeri okunmaz. Hangi sıraya ait olduğu ve teselli puanı olup olmadığı bilinmez.
function enIyilerOku(ham) {
  const temiz = {};
  if (!ham || typeof ham !== 'object') return temiz;
  for (const [tohum, k] of Object.entries(ham)) {
    if (k && Number.isFinite(k.puan)) temiz[tohum] = { puan: k.puan, verim: Number.isFinite(k.verim) ? k.verim : 0 };
  }
  return temiz;
}

function depoOku() {
  const bos = { ses: true, enIyiler: {}, turNo: 1, oyun: null, onceki: null, geri: null };
  try {
    const ham = JSON.parse(localStorage.getItem(ANAHTAR) || 'null');
    if (!ham || typeof ham !== 'object') return bos;
    return {
      ses: ham.ses !== false,
      enIyiler: enIyilerOku(ham.enIyiler),
      turNo: Number.isInteger(ham.turNo) && ham.turNo > 0 ? ham.turNo : 1,
      oyun: ham.oyun || null,
      onceki: Number.isFinite(ham.onceki) ? ham.onceki : null,
      geri: ham.geri || null // tur ortasında silinen turun kaydı. Tek adım geri alınır.
    };
  } catch {
    return bos;
  }
}

function enIyiYaz(tohum, sonuc) {
  delete depo.enIyiler[tohum];
  depo.enIyiler[tohum] = { puan: sonuc.puan, verim: sonuc.verim };
  const adlar = Object.keys(depo.enIyiler);
  while (adlar.length > SABIT.enIyiSiniri) delete depo.enIyiler[adlar.shift()];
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
const turTohumu = () => (urlTohum !== null && urlTohum !== '' ? urlTohum : K.varsayilanTohum(depo.turNo));

// ------------------------------------------------------------------ durum

const cizim = cizimOlustur(sahneEl);
const ses = sesOlustur(depo.ses);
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
const esnemeler = new Map(); // eşya kimliği -> { gecis, tepe }
const sekmeIzi = new Map(); // eşya kimliği -> son görülen çarpma şiddeti
let sonGeriAlma = -Infinity; // geri almadan hemen sonraki ikinci basış karar sayılmaz
let sonDis = 0;
let patlamaSayaci = 0;
let sarsinti = 0;
let kirli = true;
let birikim = 0;
let sonZaman = 0;
let sonBirakma = -Infinity; // çift dokunuş koruması için son bırakma anı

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

// Tur ortasında silinen tur geri alınabilir mi? Yalnız yeni turda ilk eşya bırakılana kadar.
function geriAlinabilir() {
  return Boolean(depo.geri) && sahne === 'oyun' && durum.hamleler.length === 0;
}

function hareketiSifirla() {
  fermuarAnim = null;
  kabukGecis = null;
  kabukSuruyor = false;
  esnemeler.clear();
  sekmeIzi.clear();
  sarsinti = 0;
  birikim = 0;
}

function gerilimSozu(oran) {
  return oran > 1 ? 'Taşıyor' : oran >= K.BAVUL.catlamaEsigi ? 'Gergin' : 'Rahat';
}

function hudGuncelle() {
  const oran = durum.basinc / K.BAVUL.dayanim;
  const bitti = sahne !== 'oyun';
  // Üstteki puan, fermuar şimdi çekilirse alınacak puandır. Düşüş ayrıca yazılır.
  const tahmin = K.kapanisTahmini(durum);
  if (durum.sonuc) {
    el.puan.textContent = `Puan ${durum.sonuc.puan}`;
    el.puanAlt.textContent = '';
  } else if (tahmin.patlar) {
    // Bavul taşıyor. Ana sayı teselli puanıdır. Sığsaydı alınacak puan ikincildir.
    el.puan.textContent = `Puan ${tahmin.puan}`;
    el.puanAlt.textContent = `Sığsaydı ${tahmin.toplam}`;
  } else {
    el.puan.textContent = `Puan ${tahmin.puan}`;
    el.puanAlt.textContent = tahmin.dusus > 0 ? `Çatlak −${tahmin.dusus}` : '';
  }
  el.olcer.setAttribute('aria-valuenow', String(Math.min(SABIT.olcerEnCok, yuzde(oran))));
  el.olcer.setAttribute('aria-valuetext', `Yüzde ${yuzde(oran)}. ${gerilimSozu(oran)}.`);

  const sira = K.siradaki(durum);
  const dolu = K.doluMu(durum);
  const dahaKapali = bitti || !sira || dolu;
  el.daha.setAttribute('aria-disabled', String(dahaKapali));
  el.dahaAlt.textContent = bitti ? '' : !sira ? 'Eşya bitti' : dolu ? 'Yer kalmadı' : sira.ad;
  el.fermuar.setAttribute('aria-disabled', String(bitti || durum.govdeler.length === 0));
  // Sonuçta iki karar düğmesinin yerini tek "Yeni tur" düğmesi alır.
  const sonucta = sahne === 'sonuc';
  // Tur ortasında silinen tur geri alınabiliyorsa boş bavulda işe yaramayan fermuar düğmesinin yerinde "Geri al" durur.
  const geriVar = geriAlinabilir();
  el.daha.hidden = sonucta;
  el.fermuar.hidden = sonucta || geriVar;
  el.geri.hidden = !geriVar;
  el.geriAlt.textContent = geriVar ? `Önceki tur: ${depo.geri.hamleler.length} eşya` : '';
  el.sonucYeni.hidden = !sonucta;
  kirli = true;
}

function sesDugmesi() {
  el.ses.setAttribute('aria-pressed', String(depo.ses));
  el.ses.querySelector('.dugme-metin').textContent = depo.ses ? 'Ses: Açık' : 'Ses: Kapalı';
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
  }
  const sira = K.siradaki(durum);
  if (!sira) {
    bildir('Eşya bitti. Fermuarı çekin.');
    return;
  }
  if (!K.birak(durum, nisanX)) {
    bildir('Yer kalmadı. Fermuarı çekin.');
    return;
  }
  sonBirakma = simdi;
  depo.geri = null; // yeni turda ilk eşya bırakıldı. Silinen tur artık geri gelmez.
  nisanX = K.nisanSinirla(durum, nisanX);
  depoYaz();
  hudGuncelle();
}

function oturunca(duyur = true) {
  const son = durum.govdeler[durum.govdeler.length - 1];
  const oran = durum.basinc / K.BAVUL.dayanim;
  nisanX = K.nisanSinirla(durum, nisanX);
  hudGuncelle();
  if (!duyur || !son) return;
  const sira = K.siradaki(durum);
  const parcalar = [`${K.ESYALAR[son.tur].ad} yerleşti.`, `Gerilim yüzde ${yuzde(oran)}.`];
  if (oran > 1) parcalar.push(`Bavul taşıyor. Fermuarı şimdi çekerseniz ${K.kapanisTahmini(durum).puan} teselli puanı alırsınız.`);
  else if (K.kapanisTahmini(durum).dusus > 0) parcalar.push(`Kırılgan eşya çatlar. Puan ${K.kapanisTahmini(durum).puan}.`);
  if (sira && !K.doluMu(durum)) parcalar.push(`Sıradaki: ${sira.ad}.`);
  bildir(parcalar.join(' '));
}

function fermuarEylem(suruklendi) {
  if (sahne !== 'oyun') return;
  if (performance.now() - sonGeriAlma < ayar.ciftKoruma) return;
  if (durum.evre === 'dusuyor') {
    K.oturt(durum);
    oturunca(false);
  }
  if (durum.govdeler.length === 0) {
    bildir('Önce bir eşya koyun.');
    return;
  }
  const sinir = K.fermuarSiniri(durum);
  const sonuc = K.fermuarCek(durum);
  if (!sonuc) return;
  // Sonuç hemen kesinleşir ve kaydedilir. Animasyon yalnız görüntüdür.
  // En iyi sonuç bu eşya sırasına aittir. Patlayan turun teselli puanı en iyi sonuç sayılmaz.
  const kayitli = depo.enIyiler[durum.tohum] || null;
  depo.onceki = kayitli ? kayitli.puan : null;
  if (!sonuc.patladi && (!kayitli || sonuc.puan > kayitli.puan)) enIyiYaz(durum.tohum, sonuc);
  depoYaz();
  tutma = null;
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
  bildir('Bavul patladı.');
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
  const fazla = s.fazla <= 1 ? 'Bir eşya fazlaydı.' : `${s.fazla} eşya fazlaydı.`;
  return `${s.tasiran} sığmadı. ${fazla}`;
}

const catlakMetni = (c) => `${c.ad} çatladı. ${c.tam} yerine ${c.dusuk} puan.`;

// Bu eşya sırasındaki en iyi sonuçla karşılaştırma. Teselli puanı karşılaştırılmaz.
function enIyiMetni(s) {
  const kayitli = depo.enIyiler[durum.tohum] || null;
  if (s.patladi) return kayitli ? `En iyi sonucunuz: ${kayitli.puan} puan.` : 'Henüz en iyi sonucunuz yok.';
  const onceki = depo.onceki;
  if (onceki === null) return 'İlk sonucunuz kaydedildi.';
  if (s.puan > onceki) return `Yeni en iyi sonucunuz. Önceki: ${onceki} puan.`;
  return `En iyi sonucunuz: ${kayitli ? kayitli.puan : onceki} puan.`;
}

// Panelde yazan her bilgi ekran okuyucuya da gider. Kazançta da kayıpta da.
function sonucDuyurusu(s) {
  const parcalar = s.patladi
    ? ['Bavul patladı.', nedenMetni(s), `Teselli puanı: ${s.puan}.`]
    : ['Bavul kapandı.', `${s.puan} puan.`, `Hacim verimliliği yüzde ${s.verim}.`, ...s.catlaklar.map(catlakMetni)];
  parcalar.push(enIyiMetni(s));
  return parcalar.join(' ');
}

function sonucGoster(odakla) {
  const s = durum.sonuc;
  sahne = 'sonuc';
  el.mesaj.hidden = true;
  el.sonucBaslik.textContent = s.patladi ? 'Bavul patladı.' : 'Bavul kapandı.';
  el.sonucNeden.hidden = !s.patladi;
  el.sonucNeden.textContent = s.patladi ? nedenMetni(s) : '';
  el.sonucPuan.textContent = s.patladi ? `Teselli puanı: ${s.puan}` : `${s.puan} puan`;
  el.sonucOlcum.hidden = s.patladi;
  el.sonucOlcum.textContent = s.patladi ? '' : `Hacim verimliliği: %${s.verim}`;
  el.sonucCatlak.replaceChildren(
    ...s.catlaklar.map((c) => {
      const li = document.createElement('li');
      li.dataset.metin = '';
      li.textContent = catlakMetni(c);
      return li;
    })
  );
  el.sonucCatlak.hidden = s.catlaklar.length === 0;
  el.sonucEnIyi.textContent = enIyiMetni(s);
  el.sonuc.hidden = false;
  hudGuncelle();
  if (odakla) {
    el.sonucYeni.focus({ preventScroll: true });
    // Büyük metinde sayfa kayıyorsa sonuç görünür yere gelir.
    if ('kayar' in document.documentElement.dataset) el.sonuc.scrollIntoView({ block: 'nearest' });
    bildir(sonucDuyurusu(s));
  }
}

function yeniTurEylem() {
  patlamaSayaci += 1;
  const odakSonucta = document.activeElement === el.sonucYeni;
  // Parametre yoksa sabit tohum dizisinde yalnız biten turdan sonra sıradaki tohuma geçilir.
  // Tur ortasında sıfırlama aynı eşya sırasını yeniden açar. Yanlış dokunuş sırayı yakmaz.
  const bitmisti = Boolean(durum && durum.sonuc);
  if ((urlTohum === null || urlTohum === '') && bitmisti) depo.turNo += 1;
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
  hareketiSifirla();
  nisanX = K.nisanSinirla(durum, K.BAVUL.genislik / 2);
  el.sonuc.hidden = true;
  el.mesaj.hidden = true;
  depo.onceki = null;
  depoYaz();
  hudGuncelle();
  if (odakSonucta) sahneEl.focus({ preventScroll: true });
  const sira = K.siradaki(durum);
  const parcalar = [bitmisti ? 'Yeni tur.' : 'Tur baştan açıldı.'];
  if (geriAlinabilir()) parcalar.push(`Geri al düğmesi ${depo.geri.hamleler.length} eşyalı turu geri getirir.`);
  parcalar.push(`İlk eşya: ${sira.ad}.`);
  bildir(parcalar.join(' '));
}

function geriAlEylem() {
  if (!geriAlinabilir()) return;
  const eski = depo.geri.tohum === turTohumu() ? K.yukle(depo.geri) : null;
  depo.geri = null;
  if (!eski || eski.sonuc) {
    depoYaz();
    hudGuncelle();
    bildir('Önceki tur geri getirilemedi.');
    return;
  }
  const odakGeride = document.activeElement === el.geri;
  durum = eski;
  tutma = null;
  fermuarF = 0;
  hareketiSifirla();
  sonBirakma = -Infinity;
  sonGeriAlma = performance.now();
  nisanX = K.nisanSinirla(durum, K.BAVUL.genislik / 2);
  depoYaz();
  hudGuncelle();
  // Düğme kaybolur. Odak sahneye gider. İkinci Enter fermuarı çekmez.
  if (odakGeride) sahneEl.focus({ preventScroll: true });
  bildir(`Önceki tur geri geldi. Bavulda ${durum.govdeler.length} eşya var. Gerilim yüzde ${yuzde(durum.basinc / K.BAVUL.dayanim)}.`);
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
  if (iptal && t.tur === 'esya') bildir('Eşya elinizde kaldı.');
  kirli = true;
}

// ------------------------------------------------------------------ işaretçi

function olayKonumu(olay) {
  return cizim.ekrandanDunyaya(olay.clientX, olay.clientY);
}

sahneEl.addEventListener('pointerdown', (olay) => {
  if (olay.pointerType === 'mouse' && olay.button !== 0) return;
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
  const dugmede = olay.target instanceof HTMLElement && olay.target.closest('button');
  // Tek harfli kısayollar (F ve R) yalnız sahne odaktayken çalışır. WCAG 2.1.4.
  // Sesle yazan ya da başka bir düğmede duran kişi turu yanlışlıkla bitirmez ve silmez.
  const sahnede = document.activeElement === sahneEl;
  if (olay.key === 'ArrowLeft' || olay.key === 'ArrowRight') {
    if (sahne !== 'oyun' || !K.siradaki(durum)) return;
    olay.preventDefault();
    const adim = olay.shiftKey ? SABIT.nisanInceAdim : SABIT.nisanAdimi;
    nisanX = K.nisanSinirla(durum, nisanX + (olay.key === 'ArrowLeft' ? -adim : adim));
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
    yeniTurEylem();
  } else if (olay.key === 'Escape' && tutma) {
    tutmayiBirak(true);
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
dugme(el.yeni, yeniTurEylem);
dugme(el.geri, geriAlEylem);
dugme(el.sonucYeni, yeniTurEylem);
el.ses.addEventListener('click', () => {
  depo.ses = !depo.ses;
  ses.ayar.acik = depo.ses;
  sesDugmesi();
  depoYaz();
  if (depo.ses) ses.olay({ tur: 'birak' });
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
  cizim.yerlesim(bolgeEl.getBoundingClientRect());
  kirli = true;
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
    for (const o of durum.olaylar) ses.olay(o);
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
      gecis: {
        kabuk: kabukGecis ? H.ilerleme(kabukGecis, simdi) : 1, // yeniden açılan patlak tur son halinde görünür
        sarsintiFaz: H.faz('sarsinti', simdi)
      },
      esneme: esnemeDegerleri(simdi),
      sarsinti: azHareketSorgu.matches ? 0 : sarsinti
    });
  }
  requestAnimationFrame(kare);
}

// ------------------------------------------------------------------ başlangıç

function basla() {
  tokenYenile();
  const kayit = depo.oyun && depo.oyun.tohum === turTohumu() ? K.yukle(depo.oyun) : null;
  durum = kayit || K.yeniTur(turTohumu());
  if (depo.geri && (depo.geri.tohum !== turTohumu() || durum.hamleler.length > 0)) depo.geri = null;
  nisanX = K.nisanSinirla(durum, K.BAVUL.genislik / 2);
  sesDugmesi();
  if (durum.sonuc) {
    // Biten tur yeniden açılırsa sonuç doğrudan görünür. Sahne yeniden oynatılmaz.
    fermuarF = durum.sonuc.patladi ? 0 : 1;
    sonucGoster(false);
  } else {
    if (!kayit) depoYaz();
    hudGuncelle();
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
    evre: durum.evre,
    sahne,
    sira: [...durum.sira],
    sayac: durum.sayac,
    esyaSayisi: durum.govdeler.length,
    hamleler: [...durum.hamleler],
    oran: durum.basinc / K.BAVUL.dayanim,
    puan: K.toplamPuan(durum),
    sonuc: durum.sonuc ? { ...durum.sonuc } : null,
    nisanX,
    fermuarF,
    tutulan: tutma ? tutma.tur : null,
    dolu: K.doluMu(durum),
    govdeler: durum.govdeler.map((g) => ({ tur: g.tur, x: g.x, y: g.y }))
  }),
  nokta: (x, y) => cizim.dunyadanEkrana(x, y),
  kol: () => cizim.fermuarKolu(fermuarF),
  bavulKutu: () => cizim.bavulKutusu(),
  tasiran: () => cizim.tasiranKutusu(),
  esyaKutulari: () => cizim.esyaKutulari(),
  gecis: () => {
    const simdi = performance.now();
    return {
      kabuk: kabukGecis ? H.ilerleme(kabukGecis, simdi) : null,
      kabukOran: kabukGecis ? H.oran(kabukGecis, simdi) : null,
      kabukSure: kabukGecis ? H.suresi(kabukGecis) : null
    };
  },
  bolge: () => {
    const r = bolgeEl.getBoundingClientRect();
    return { left: r.left, top: r.top, width: r.width, height: r.height };
  }
};

basla();
