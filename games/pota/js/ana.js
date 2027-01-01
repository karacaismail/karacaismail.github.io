// Tam ekran Pota sahnesi etkileşimi, işaretçi iptali, atomik yerel kayıt ve yardımcı teknoloji bildirimleri
import './klavye.js';
import {
  ELEMENTLER,
  oyunOlustur,
  tasBirak,
  potaAdimi,
  potayiSars,
  sinerjiSec,
  yeniKosuBaslat,
  enYakinCiftiBul,
  dalgaBilgisi,
  kivilcimBonusuYuzde
} from './simya.js';
import { sahneCiziciOlustur } from './cizim.js';
import { duyuMotoruOlustur } from './ses.js';

const KAYIT_ANAHTARI = 'pota.durum.v1';
const sorgu = new URLSearchParams(location.search);
const urlTohum = Number(sorgu.get('tohum'));
const gunlukTohum = (() => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
})();

function kayitOku() {
  try {
    const ham = localStorage.getItem(KAYIT_ANAHTARI);
    if (!ham) return null;
    return JSON.parse(ham);
  } catch {
    return null;
  }
}

function kayitYaz(oyun, duyu) {
  try {
    const veri = {
      tohum: oyun.tohum,
      dalga: oyun.dalga,
      oz: oyun.oz,
      oncekiHedef: oyun.oncekiHedef,
      hedefOz: oyun.hedefOz,
      eksikOz: oyun.eksikOz,
      durum: oyun.durum,
      sonTasId: oyun.sonTasId,
      kullanilanAtis: oyun.kullanilanAtis,
      kalanAtis: oyun.kalanAtis,
      sarsmaHakki: oyun.sarsmaHakki,
      enYuksekTekAtis: oyun.enYuksekTekAtis,
      enYuksekDalga: oyun.enYuksekDalga,
      ocakKivilcimi: oyun.ocakKivilcimi,
      sonKivilcim: oyun.sonKivilcim || 0,
      tamTorba: oyun.tamTorba,
      torba: oyun.torba,
      taslar: oyun.taslar.map((t) => ({
        id: t.id,
        tur: t.tur,
        seviye: t.seviye,
        x: t.x,
        y: t.y,
        vx: t.vx,
        vy: t.vy,
        r: t.r,
        kopyalandi: !!t.kopyalandi
      })),
      muhurler: oyun.muhurler,
      kaliciBonuslar: oyun.kaliciBonuslar,
      secenekler: oyun.secenekler,
      ses: duyu.ayar.ses,
      titresim: duyu.ayar.titresim
    };
    localStorage.setItem(KAYIT_ANAHTARI, JSON.stringify(veri));
  } catch {}
}

const kayitli = Number.isInteger(urlTohum) && urlTohum > 0 ? null : kayitOku();
const baslangicTohum = Number.isInteger(urlTohum) && urlTohum > 0 ? urlTohum : kayitli?.tohum || gunlukTohum;
const oyun = oyunOlustur({ tohum: baslangicTohum });

if (kayitli && Array.isArray(kayitli.taslar) && Array.isArray(kayitli.torba)) {
  const maksTasId = kayitli.taslar.reduce((maks, t) => Math.max(maks, Number(t.id) || 0), 0);
  const yuklenenDalga = kayitli.dalga || 1;
  Object.assign(oyun, {
    dalga: yuklenenDalga,
    kip: dalgaBilgisi(yuklenenDalga),
    oz: kayitli.oz || 0,
    oncekiHedef: kayitli.oncekiHedef || 0,
    hedefOz: kayitli.hedefOz || 190,
    eksikOz: kayitli.eksikOz || 0,
    durum: kayitli.durum || 'oyun',
    sonTasId: Math.max(kayitli.sonTasId || 0, maksTasId),
    kullanilanAtis: kayitli.kullanilanAtis || 0,
    kalanAtis: kayitli.torba.length,
    sarsmaHakki: kayitli.sarsmaHakki ?? 1,
    enYuksekTekAtis: kayitli.enYuksekTekAtis || 0,
    enYuksekDalga: kayitli.enYuksekDalga || 1,
    ocakKivilcimi: kayitli.ocakKivilcimi || 0,
    sonKivilcim: kayitli.sonKivilcim || 6,
    tamTorba: kayitli.tamTorba || oyun.tamTorba,
    torba: kayitli.torba,
    taslar: kayitli.taslar.map((t) => ({
      ...t,
      olcek: 1,
      olcekHiz: 0,
      manyetikSure: 0,
      dokundu: new Set()
    })),
    muhurler: kayitli.muhurler || oyun.muhurler,
    kaliciBonuslar: kayitli.kaliciBonuslar || [],
    secenekler: kayitli.secenekler || []
  });
  if (oyun.durum === 'kayip') oyun.yakinCift = enYakinCiftiBul(oyun);
}

const duyu = duyuMotoruOlustur({
  ses: kayitli?.ses ?? true,
  titresim: kayitli?.titresim ?? true
});

const canvas = document.getElementById('pota-sahne');
const cizici = sahneCiziciOlustur(canvas);

const elDalga = document.getElementById('dalga-etiket');
const elKip = document.getElementById('dalga-kip');
const elOz = document.getElementById('oz-deger');
const elAtisSayac = document.getElementById('atis-sayac');
const elZincir = document.getElementById('zincir-rozet');
const elIlerleme = document.getElementById('ilerleme-dolu');
const elCanliDurum = document.getElementById('canli-bildirim');
const elEldekiIpucu = document.getElementById('eldeki-ipucu');

const btnBirak = document.getElementById('btn-birak');
const btnSars = document.getElementById('btn-sars');
const btnTorba = document.getElementById('btn-torba');
const btnTorbaKapat = document.getElementById('btn-torba-kapat');
const btnSes = document.getElementById('btn-ses');
const btnTitresim = document.getElementById('btn-titresim');

const cekmece = document.getElementById('torba-cekmece');
const elTorbaOzet = document.getElementById('torba-ozet');
const elTasDizisi = document.getElementById('torba-listesi');
const elKaliciHavuz = document.getElementById('kalici-havuz-listesi');
const elMuhurListesi = document.getElementById('muhur-listesi');
const elElementRehberi = document.getElementById('element-rehberi');

const panelSinerji = document.getElementById('sinerji-panel');
const izgaraSinerji = document.getElementById('sinerji-izgara');

const seritKayip = document.getElementById('kayip-serit');
const elKayipBaslik = document.getElementById('kayip-baslik');
const elKayipAlt = document.getElementById('kayip-alt');
const btnYeniKosu = document.getElementById('btn-yeni-kosu');

function dugmeMetniYaz(dugme, metin) {
  const span = dugme.querySelector('.dugme-metin');
  if (span) span.textContent = metin;
  else dugme.textContent = metin;
}

function nisanBolgesiAdi(x) {
  const yuzde = Math.round((Math.abs(x) / 0.3) * 100);
  if (x < -0.14) return `Sol mühür hizası (%${yuzde} sol)`;
  if (x > 0.14) return `Sağ mühür hizası (%${yuzde} sağ)`;
  if (yuzde === 0) return 'Tam merkez hizası';
  return x < 0 ? `Merkez sol hizası (%${yuzde} sol)` : `Merkez sağ hizası (%${yuzde} sağ)`;
}

function potaTasOzeti() {
  if (oyun.taslar.length === 0) return 'Pota şu an boş.';
  const ozet = oyun.taslar
    .slice(0, 6)
    .map((t) => {
      const bolge = t.x < -0.1 ? 'solda' : t.x > 0.1 ? 'sağda' : 'ortada';
      return `${bolge} ${ELEMENTLER[t.tur].ad} Seviye ${t.seviye}`;
    })
    .join(', ');
  return `Potada ${oyun.taslar.length} taş var: ${ozet}.`;
}

function sahneAriaGuncelle() {
  if (oyun.durum === 'secim') {
    canvas.setAttribute(
      'aria-label',
      `Simya potası. Dalga ${oyun.dalga} tamamlandı, ${oyun.oz} Öz toplandı. Aşağıdaki üç sinerji seçeneğinden birini seçin.`
    );
    return;
  }
  if (oyun.durum === 'kayip') {
    const ciftBilgi = oyun.yakinCift
      ? ` Birleşmeye en yakın taş çifti: ${ELEMENTLER[oyun.yakinCift[0].tur].ad} Seviye ${oyun.yakinCift[0].seviye} ve ` +
        `${ELEMENTLER[oyun.yakinCift[1].tur].ad} Seviye ${oyun.yakinCift[1].seviye}.`
      : '';
    canvas.setAttribute(
      'aria-label',
      `Simya potası. Koşu tamamlandı. Hedefe ${oyun.eksikOz} Öz kalmıştı.${ciftBilgi} Yeni Koşu Başlat düğmesini kullanabilirsiniz.`
    );
    return;
  }
  const eldeki = oyun.torba[0];
  const tasBilgi = eldeki
    ? `Eldeki taş: ${ELEMENTLER[eldeki.tur].ad} Seviye ${eldeki.seviye}.`
    : oyun.sarsmaHakki > 0
      ? `Atış kalmadı, ${oyun.sarsmaHakki} pota sarsma hakkınız hazır.`
      : 'Eldeki taş kalmadı.';
  canvas.setAttribute(
    'aria-label',
    `Simya potası. Dalga ${oyun.dalga}, ${oyun.oz} bölü ${oyun.hedefOz} Öz, kalan atış ${oyun.kalanAtis}. ` +
      `${tasBilgi} ${potaTasOzeti()} Nişan: ${nisanBolgesiAdi(oyun.nisanX)}. ` +
      `Sol ve sağ oklarla nişan alın, Boşluk tuşuyla bırakın, S tuşuyla sarsın.`
  );
}

let sonDurum = '';

function ekraniGuncelle(zorla = false) {
  elDalga.textContent = `Dalga ${oyun.dalga}`;
  elKip.textContent = oyun.kip?.etiket || 'Simya Ocağı';
  elOz.textContent = `${oyun.oz} / ${oyun.hedefOz} Öz`;
  elAtisSayac.textContent = `Atış: ${oyun.kalanAtis}`;

  if (oyun.aktifAtis && oyun.zincirCarpani > 1.05) {
    elZincir.hidden = false;
    elZincir.textContent = `×${oyun.zincirCarpani.toFixed(1).replace('.', ',')} Zincir`;
  } else {
    elZincir.hidden = true;
  }

  const oran = Math.min(100, Math.max(0, ((oyun.oz - oyun.oncekiHedef) / Math.max(1, oyun.hedefOz - oyun.oncekiHedef)) * 100));
  elIlerleme.style.width = `${oran.toFixed(1)}%`;

  const hedefDoldu = oyun.oz >= oyun.hedefOz;
  const birakPasif = oyun.durum !== 'oyun' || oyun.atisBekleme > 0 || oyun.torba.length === 0 || hedefDoldu;
  btnBirak.setAttribute('aria-disabled', String(birakPasif));

  if (hedefDoldu && oyun.durum === 'oyun') {
    dugmeMetniYaz(btnBirak, 'Hedef Doldu');
  } else if (oyun.torba.length > 0) {
    const el = ELEMENTLER[oyun.torba[0].tur];
    const sevEk = oyun.torba[0].seviye > 1 ? ` · Seviye ${oyun.torba[0].seviye}` : '';
    dugmeMetniYaz(btnBirak, `Bırak: ${el.ad} ${el.sembol}${sevEk}`);
  } else {
    dugmeMetniYaz(btnBirak, 'Atış Bitti');
  }

  const sarsPasif = oyun.durum !== 'oyun' || oyun.sarsmaHakki <= 0 || oyun.taslar.length === 0;
  btnSars.setAttribute('aria-disabled', String(sarsPasif));
  dugmeMetniYaz(btnSars, `Potayı Sars (${oyun.sarsmaHakki})`);

  dugmeMetniYaz(btnTorba, `Torba ve Rehber (${oyun.torba.length})`);

  btnSes.setAttribute('aria-pressed', String(duyu.ayar.ses));
  dugmeMetniYaz(btnSes, duyu.ayar.ses ? 'Ses: Açık' : 'Ses: Kapalı');

  btnTitresim.setAttribute('aria-pressed', String(duyu.ayar.titresim));
  dugmeMetniYaz(btnTitresim, duyu.ayar.titresim ? 'Titreşim: Açık' : 'Titreşim: Kapalı');

  // İlk ekranda element adı, seviyesi, özelliği, sıradaki taş ve kurtarma sarsma durumu açıkça görünür
  if (oyun.durum === 'oyun' && oyun.torba.length > 0) {
    const aktifTas = oyun.torba[0];
    const el = ELEMENTLER[aktifTas.tur];
    const siradakiMetin =
      oyun.torba.length > 1
        ? ` Sıradaki: ${ELEMENTLER[oyun.torba[1].tur].sembol} ${ELEMENTLER[oyun.torba[1].tur].ad}.`
        : '';
    const sarsNotu = oyun.taslar.length === 0 ? ' Sarsma potada taş varken açılır.' : '';
    elEldekiIpucu.hidden = false;
    elEldekiIpucu.textContent = `${el.sembol} ${el.ad} (Seviye ${aktifTas.seviye}): ${el.aciklama}${siradakiMetin}${sarsNotu}`;
  } else if (oyun.durum === 'oyun' && oyun.torba.length === 0 && oyun.sarsmaHakki > 0 && oyun.taslar.length > 0) {
    elEldekiIpucu.hidden = false;
    elEldekiIpucu.textContent = 'Atışlar bitti. Taşları birleştirmek için Potayı Sars hakkınızı kullanın.';
  } else {
    elEldekiIpucu.hidden = true;
  }

  sahneAriaGuncelle();

  if (!cekmece.hidden) {
    const bonusYuzde = kivilcimBonusuYuzde(oyun.ocakKivilcimi);
    elTorbaOzet.textContent =
      `Bu dalgada kalan çekiliş: ${oyun.torba.length} taş. Toplam torba havuzu: ${oyun.tamTorba.length} taş. ` +
      `Ocak Kıvılcımı: ${oyun.ocakKivilcimi} (her 10 kıvılcım yeni koşuda +%2 öz verir, etkin bonus: +%${bonusYuzde}).`;

    elTasDizisi.innerHTML = oyun.torba.length
      ? oyun.torba
          .map((t) => {
            const b = ELEMENTLER[t.tur];
            return `<li class="tas-etiket">${b.sembol} ${b.ad} · Seviye ${t.seviye}</li>`;
          })
          .join('')
      : '<li class="tas-etiket">Bu dalgada çekilecek taş kalmadı.</li>';

    const havuzSayim = new Map();
    for (const t of oyun.tamTorba) {
      const anahtar = `${t.tur}:${t.seviye}`;
      havuzSayim.set(anahtar, (havuzSayim.get(anahtar) || 0) + 1);
    }
    const havuzSatir = [...havuzSayim.entries()]
      .map(([k, adet]) => {
        const [tur, sev] = k.split(':');
        return `${adet}× ${ELEMENTLER[tur].sembol} ${ELEMENTLER[tur].ad} Seviye ${sev}`;
      })
      .join(', ');
    const harliSayisi = oyun.kaliciBonuslar.filter((k) => k === 'harli_ocak').length;
    const kepceSayisi = oyun.kaliciBonuslar.filter((k) => k === 'derin_kepce').length;
    const kuralMetni =
      harliSayisi || kepceSayisi
        ? [
            harliSayisi ? `Harlı Ocak (+%${harliSayisi * 35} öz)` : '',
            kepceSayisi ? `Derin Kepçe (+${kepceSayisi} atış)` : ''
          ]
            .filter(Boolean)
            .join(', ')
        : 'Henüz ek Kazan Ustası kuralı seçilmedi.';
    elKaliciHavuz.innerHTML =
      `<li><strong>Tam Havuz (${oyun.tamTorba.length} taş):</strong> ${havuzSatir}.</li>` +
      `<li><strong>Etkin Kazan Kuralları:</strong> ${kuralMetni}</li>`;

    elMuhurListesi.innerHTML = oyun.muhurler
      .map((m) => `<li><strong>${m.sembol} ${m.ad}:</strong> ${m.aciklama}</li>`)
      .join('');

    elElementRehberi.innerHTML =
      Object.values(ELEMENTLER)
        .map((b) => `<li><strong>${b.sembol} ${b.ad}:</strong> ${b.aciklama}</li>`)
        .join('') +
      '<li><strong>İptal ve Klavye:</strong> Atışı iptal etmek için parmağınızı pota dışına çekip bırakın. ' +
      'Klavyede Sol ve Sağ oklarla nişan alın, Boşluk ile bırakın, S ile sarsın.</li>';
  }

  if (zorla || oyun.durum !== sonDurum) {
    sonDurum = oyun.durum;

    if (oyun.durum === 'secim') {
      panelSinerji.hidden = false;
      seritKayip.hidden = true;
      izgaraSinerji.innerHTML = oyun.secenekler
        .map(
          (s, idx) => `
          <button type="button" class="sinerji-kart" data-sinerji="${idx}">
            <span class="sinerji-tur">${s.etiket}</span>
            <span class="sinerji-ad">${s.ad}</span>
            <span class="sinerji-metin">${s.aciklama}</span>
          </button>`
        )
        .join('');
      elCanliDurum.textContent = `Dalga ${oyun.dalga} tamamlandı. Yeni dalga için bir sinerji seçin.`;
      const ilkKart = izgaraSinerji.querySelector('button');
      if (document.documentElement.hasAttribute('data-klavye')) ilkKart?.focus();
    } else if (oyun.durum === 'kayip') {
      panelSinerji.hidden = true;
      seritKayip.hidden = false;
      const yeniBonus = kivilcimBonusuYuzde(oyun.ocakKivilcimi);
      elKayipBaslik.textContent = `Hedefe ${oyun.eksikOz} Öz kalmıştı.`;
      elKayipAlt.textContent =
        `+${oyun.sonKivilcim || 6} Ocak Kıvılcımı eklendi (Toplam: ${oyun.ocakKivilcimi}, yeni koşu öz bonusu: +%${yeniBonus}).`;
      elCanliDurum.textContent = `Dalga ${oyun.dalga} bitti. Hedefe ${oyun.eksikOz} öz kalmıştı.`;
      if (document.documentElement.hasAttribute('data-klavye')) btnYeniKosu.focus();
    } else {
      panelSinerji.hidden = true;
      seritKayip.hidden = true;
    }
  }
}

// İşaretçi temas etkileşimi ve WCAG 2.5.2 işaretçi iptali (yalnız birincil tuş, sahne dışına çıkınca iptal)
let aktifPointer = null;

function sahneIcindeMi(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || oyun.durum !== 'oyun') return;
  aktifPointer = e.pointerId;
  oyun.nisanIptal = false;
  canvas.setPointerCapture(e.pointerId);
  oyun.nisanX = cizici.ekrandanNormX(e.clientX);
  sahneAriaGuncelle();
});

canvas.addEventListener('pointermove', (e) => {
  if (oyun.durum !== 'oyun') return;
  if (aktifPointer === e.pointerId) {
    const iceride = sahneIcindeMi(e.clientX, e.clientY);
    oyun.nisanIptal = !iceride;
    if (iceride) oyun.nisanX = cizici.ekrandanNormX(e.clientX);
  } else if (e.pointerType === 'mouse' && aktifPointer === null) {
    oyun.nisanX = cizici.ekrandanNormX(e.clientX);
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (aktifPointer !== e.pointerId) return;
  aktifPointer = null;
  const iceride = sahneIcindeMi(e.clientX, e.clientY);
  oyun.nisanIptal = false;
  if (!iceride) {
    elCanliDurum.textContent = 'Taş bırakma iptal edildi.';
    return;
  }
  oyun.nisanX = cizici.ekrandanNormX(e.clientX);
  if (tasBirak(oyun, oyun.nisanX)) {
    kayitYaz(oyun, duyu);
    ekraniGuncelle();
  }
});

canvas.addEventListener('pointercancel', () => {
  aktifPointer = null;
  oyun.nisanIptal = false;
});

function okIleNisanAl(e) {
  if (oyun.durum !== 'oyun') return false;
  const adim = e.shiftKey ? 0.025 : 0.065;
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    oyun.nisanX = Math.max(-0.3, oyun.nisanX - adim);
    sahneAriaGuncelle();
    elCanliDurum.textContent = `Nişan: ${nisanBolgesiAdi(oyun.nisanX)}.`;
    return true;
  }
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    oyun.nisanX = Math.min(0.3, oyun.nisanX + adim);
    sahneAriaGuncelle();
    elCanliDurum.textContent = `Nişan: ${nisanBolgesiAdi(oyun.nisanX)}.`;
    return true;
  }
  return false;
}

canvas.addEventListener('keydown', (e) => {
  if (oyun.durum !== 'oyun') return;
  if (okIleNisanAl(e)) return;
  if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    if (tasBirak(oyun, oyun.nisanX)) {
      kayitYaz(oyun, duyu);
      ekraniGuncelle();
    }
  } else if (e.key === 's' || e.key === 'S') {
    e.preventDefault();
    if (potayiSars(oyun)) {
      elCanliDurum.textContent = 'Pota sarsıldı.';
      kayitYaz(oyun, duyu);
      ekraniGuncelle();
    }
  }
});

btnBirak.addEventListener('keydown', (e) => {
  okIleNisanAl(e);
});

btnBirak.addEventListener('click', () => {
  if (btnBirak.getAttribute('aria-disabled') === 'true') return;
  if (tasBirak(oyun, oyun.nisanX)) {
    kayitYaz(oyun, duyu);
    ekraniGuncelle();
  }
});

btnSars.addEventListener('click', () => {
  if (btnSars.getAttribute('aria-disabled') === 'true') return;
  if (potayiSars(oyun)) {
    elCanliDurum.textContent = 'Pota sarsıldı.';
    kayitYaz(oyun, duyu);
    ekraniGuncelle();
  }
});

function cekmeceKapat(odakDonsun = true) {
  if (cekmece.hidden) return;
  cekmece.hidden = true;
  btnTorba.setAttribute('aria-expanded', 'false');
  if (odakDonsun) btnTorba.focus();
}

btnTorba.addEventListener('click', () => {
  cekmece.hidden = !cekmece.hidden;
  btnTorba.setAttribute('aria-expanded', String(!cekmece.hidden));
  ekraniGuncelle();
});

btnTorbaKapat.addEventListener('click', () => {
  cekmeceKapat(true);
});

cekmece.addEventListener('keydown', (e) => {
  const altBolge = cekmece.closest('.alt-bolge');
  if (!altBolge) return;
  if (e.key === 'ArrowDown') {
    altBolge.scrollBy({ top: 48, behavior: 'auto' });
  } else if (e.key === 'ArrowUp') {
    altBolge.scrollBy({ top: -48, behavior: 'auto' });
  }
});

addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !cekmece.hidden) {
    e.preventDefault();
    cekmeceKapat(true);
  }
});

btnSes.addEventListener('click', () => {
  duyu.ayar.ses = !duyu.ayar.ses;
  kayitYaz(oyun, duyu);
  ekraniGuncelle();
});

btnTitresim.addEventListener('click', () => {
  duyu.ayar.titresim = !duyu.ayar.titresim;
  kayitYaz(oyun, duyu);
  ekraniGuncelle();
});

izgaraSinerji.addEventListener('click', (e) => {
  const kart = e.target.closest('[data-sinerji]');
  if (!kart) return;
  const indeks = Number(kart.dataset.sinerji);
  if (sinerjiSec(oyun, indeks)) {
    kayitYaz(oyun, duyu);
    ekraniGuncelle(true);
    elCanliDurum.textContent = `Dalga ${oyun.dalga} başladı. Hedef ${oyun.hedefOz} Öz.`;
    if (document.documentElement.hasAttribute('data-klavye')) canvas.focus();
  }
});

btnYeniKosu.addEventListener('click', () => {
  yeniKosuBaslat(oyun, oyun.tohum + 1);
  kayitYaz(oyun, duyu);
  ekraniGuncelle(true);
  elCanliDurum.textContent = 'Yeni simya koşusu başladı.';
  if (document.documentElement.hasAttribute('data-klavye')) canvas.focus();
});

window.__POTA_DURUM__ = () => ({
  dalga: oyun.dalga,
  kip: oyun.kip?.etiket || '',
  oz: oyun.oz,
  hedefOz: oyun.hedefOz,
  durum: oyun.durum,
  tasSayisi: oyun.taslar.length,
  kullanilanAtis: oyun.kullanilanAtis,
  kalanAtis: oyun.kalanAtis,
  sarsmaHakki: oyun.sarsmaHakki,
  muhurSayisi: oyun.muhurler.length
});

window.__POTA_CANVAS_YAZI_PX__ = () => cizici.tabanYaziPx();

window.__POTA_TEST_DURUM__ = (hedefDurum) => {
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
  }
  ekraniGuncelle(true);
};

const hareketKisiti = matchMedia('(prefers-reduced-motion: reduce)');
let sonZaman = performance.now();

function dongu(simdi) {
  const dt = (simdi - sonZaman) / 1000;
  sonZaman = simdi;

  const oncekiDurum = oyun.durum;
  const oncekiOz = oyun.oz;
  const oncekiBekleme = oyun.atisBekleme > 0;
  const oncekiAktif = oyun.aktifAtis;

  potaAdimi(oyun, dt);

  while (oyun.olaylar.length > 0) {
    duyu.olayIsle(oyun.olaylar.shift());
  }

  const beklemeBitti = oncekiBekleme && oyun.atisBekleme <= 0;
  const atisDuruldu = oncekiAktif && !oyun.aktifAtis;

  if (beklemeBitti || atisDuruldu || oyun.oz !== oncekiOz || oyun.durum !== oncekiDurum) {
    if (atisDuruldu && oyun.durum === 'oyun') {
      elCanliDurum.textContent =
        `Atış tamamlandı: +${oyun.sonTamamlananAtisOz || 0} Öz. ` +
        `Toplam ${oyun.oz} / ${oyun.hedefOz} Öz, kalan atış ${oyun.kalanAtis}.`;
    }
    if (atisDuruldu || oyun.durum !== oncekiDurum) {
      kayitYaz(oyun, duyu);
    }
    ekraniGuncelle();
  }

  cizici.ciz(oyun, hareketKisiti.matches);
  requestAnimationFrame(dongu);
}

ekraniGuncelle(true);
requestAnimationFrame(dongu);
