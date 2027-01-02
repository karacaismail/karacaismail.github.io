// Kısa prosedürel Web Audio sesleri. Müzik yoktur. Titreşim bu dosyada değildir: js/titresim.js.
// Sürelerin hepsi css/tokenlar.css içindeki --sure-ses-* tokenlarından okunur. Bu dosyada süre değeri yoktur.
// Frekans ve ses düzeyi tek SES bloğundadır. Gürültü tohumlu üreteçten gelir.
import { uretec } from './kural.js';

// Süre adı ve onu veren token. Yeni ses süresi yalnız buraya ve tokenlar.css içine eklenir.
export const SES_TOKENLARI = Object.freeze({
  giris: 'sure-ses-giris',
  kuyruk: 'sure-ses-kuyruk',
  birak: 'sure-ses-birak',
  carpma: 'sure-ses-carpma',
  carpmaArasi: 'sure-ses-carpma-arasi',
  oturdu: 'sure-ses-oturdu',
  puan: 'sure-ses-puan',
  esik: 'sure-ses-esik',
  dis: 'sure-ses-dis',
  nota: 'sure-ses-nota',
  notaUzun: 'sure-ses-nota-uzun',
  notaArasi: 'sure-ses-nota-arasi',
  catlak: 'sure-ses-catlak',
  patlama: 'sure-ses-patlama'
});

// Frekans (Hz), ses düzeyi ve oranlar. Hiçbiri süre değildir.
const SES = Object.freeze({
  saniyeBoleni: 1000,
  sessiz: 0.0008,
  enAzFrekans: 30,
  gurultuTohumu: 20270102,
  birakBas: 520,
  birakBit: 380,
  birakDuzey: 0.07,
  carpmaTaban: 90,
  carpmaSert: 170,
  carpmaUst: 1.4,
  carpmaAlt: 0.7,
  carpmaDuzey: 0.04,
  carpmaSiddet: 0.09,
  carpmaSertEsik: 0.6,
  carpmaTinlama: 2.6,
  carpmaTinlamaDuzey: 0.025,
  oturduTaban: 260,
  oturduAralik: 0.9,
  oturduTavan: 1.3,
  oturduDuzey: 0.06,
  oturduBeslik: 1.5,
  oturduBeslikDuzey: 0.03,
  gerginKayma: 1.03,
  gerginDuzey: 0.025,
  puanBas: 1320,
  puanBit: 1760,
  puanDuzey: 0.035,
  esikBas: 466,
  esikBit: 440,
  esikAlt: 110,
  esikDuzey: 0.06,
  tastiBas: 300,
  tastiBit: 640,
  tastiDuzey: 0.07,
  disTaban: 900,
  disBitis: 700,
  disAralik: 700,
  disDuzey: 0.03,
  notaDo: 523,
  notaMi: 659,
  notaSol: 784,
  notaDuzey: 0.085,
  catlakBas: 1800,
  catlakBit: 600,
  catlakDuzey: 0.06,
  patlamaBas: 220,
  patlamaBit: 45,
  patlamaDuzey: 0.16,
  patlamaAltBas: 130,
  patlamaAltBit: 40,
  patlamaAltDuzey: 0.18,
  patlamaGurultu: 0.2,
  patlamaSuzgec: 1400
});

export function sesOlustur(acik = true) {
  let baglam = null;
  let gurultuTamponu = null;
  let sonCarpma = 0;
  const ayar = { acik };
  const sure = {}; // saniye. Tokenlar okunmadan ses çalınmaz.
  let hazir = false;

  // okuyucu: { sure(ad) }. Tarayıcıda tokenOku() verir.
  function tokenlar(okuyucu) {
    for (const [ad, token] of Object.entries(SES_TOKENLARI)) sure[ad] = okuyucu.sure(token) / SES.saniyeBoleni;
    hazir = Object.values(sure).every((v) => v > 0);
  }

  function ac() {
    if (!ayar.acik || !hazir) return null;
    const Tur = window.AudioContext || window.webkitAudioContext;
    if (!Tur) return null;
    try {
      if (!baglam) baglam = new Tur();
      if (baglam.state === 'suspended') baglam.resume().catch(() => {});
    } catch {
      return null;
    }
    return baglam;
  }

  function zarf(a, t, uzunluk, duzey) {
    const kz = a.createGain();
    kz.gain.setValueAtTime(SES.sessiz, t);
    kz.gain.exponentialRampToValueAtTime(duzey, t + sure.giris);
    kz.gain.exponentialRampToValueAtTime(SES.sessiz, t + uzunluk);
    kz.connect(a.destination);
    return kz;
  }

  function ton(bas, bit, uzunluk, tur, duzey, bekle = 0) {
    const a = ac();
    if (!a) return;
    try {
      const t = a.currentTime + bekle;
      const osc = a.createOscillator();
      osc.type = tur;
      osc.frequency.setValueAtTime(bas, t);
      if (bit !== bas) osc.frequency.exponentialRampToValueAtTime(Math.max(SES.enAzFrekans, bit), t + uzunluk);
      osc.connect(zarf(a, t, uzunluk, duzey));
      osc.start(t);
      osc.stop(t + uzunluk + sure.kuyruk);
    } catch {
      /* ses çalınamazsa oyun sürer */
    }
  }

  // Süzülmüş gürültü: patlamanın yırtılma sesi. Tampon bir kez, tohumlu üreteçle dolar.
  function gurultu(uzunluk, duzey, kesim) {
    const a = ac();
    if (!a) return;
    try {
      if (!gurultuTamponu) {
        gurultuTamponu = a.createBuffer(1, Math.ceil(a.sampleRate * sure.patlama), a.sampleRate);
        const veri = gurultuTamponu.getChannelData(0);
        const r = uretec(SES.gurultuTohumu);
        for (let i = 0; i < veri.length; i++) veri[i] = r() * 2 - 1;
      }
      const t = a.currentTime;
      const kaynak = a.createBufferSource();
      kaynak.buffer = gurultuTamponu;
      const suzgec = a.createBiquadFilter();
      suzgec.type = 'lowpass';
      suzgec.frequency.setValueAtTime(kesim, t);
      kaynak.connect(suzgec);
      suzgec.connect(zarf(a, t, uzunluk, duzey));
      kaynak.start(t);
      kaynak.stop(t + uzunluk + sure.kuyruk);
    } catch {
      /* ses çalınamazsa oyun sürer */
    }
  }

  const ses = {
    birak() {
      ton(SES.birakBas, SES.birakBit, sure.birak, 'triangle', SES.birakDuzey);
    },
    carpma(o) {
      const simdi = performance.now();
      if (simdi - sonCarpma < sure.carpmaArasi * SES.saniyeBoleni) return;
      sonCarpma = simdi;
      const taban = SES.carpmaTaban + o.sert * SES.carpmaSert;
      const sert = o.sert > SES.carpmaSertEsik;
      ton(taban * SES.carpmaUst, taban * SES.carpmaAlt, sure.carpma, sert ? 'square' : 'sine', SES.carpmaDuzey + o.siddet * SES.carpmaSiddet);
      // Sert eşya kısa bir tınlama bırakır. Yumuşak eşya boğuk kalır.
      if (sert) ton(taban * SES.carpmaTinlama, taban * SES.carpmaTinlama, sure.carpma, 'triangle', SES.carpmaTinlamaDuzey * o.siddet);
    },
    // Oturma sesi gerilimle tizleşir. Eşik aşılmışsa hafif bir uyumsuzluk eklenir.
    oturdu(o) {
      const f = SES.oturduTaban * 2 ** (Math.min(SES.oturduTavan, o.oran) * SES.oturduAralik);
      ton(f, f, sure.oturdu, 'sine', SES.oturduDuzey);
      ton(f * SES.oturduBeslik, f * SES.oturduBeslik, sure.oturdu, 'sine', SES.oturduBeslikDuzey);
      if (o.gergin) ton(f * SES.gerginKayma, f * SES.gerginKayma, sure.oturdu, 'sawtooth', SES.gerginDuzey);
      if (o.artis > 0) ton(SES.puanBas, SES.puanBit, sure.puan, 'sine', SES.puanDuzey, sure.oturdu);
    },
    // Eşik: iki kısa uyarı vuruşu ve alttan bir gerilme sesi.
    esik() {
      ton(SES.esikBas, SES.esikBit, sure.esik, 'square', SES.esikDuzey);
      ton(SES.esikBas, SES.esikBit, sure.esik, 'square', SES.esikDuzey, sure.esik + sure.kuyruk);
      ton(SES.esikAlt, SES.esikAlt, sure.esik + sure.esik, 'sawtooth', SES.esikDuzey);
    },
    tasti() {
      ton(SES.tastiBas, SES.tastiBit, sure.esik + sure.esik, 'sawtooth', SES.tastiDuzey);
    },
    dis(o) {
      ton(SES.disTaban + o.f * SES.disAralik, SES.disBitis + o.f * SES.disAralik, sure.dis, 'square', SES.disDuzey);
    },
    kapandi() {
      ton(SES.notaDo, SES.notaDo, sure.nota, 'sine', SES.notaDuzey);
      ton(SES.notaMi, SES.notaMi, sure.nota, 'sine', SES.notaDuzey, sure.notaArasi);
      ton(SES.notaSol, SES.notaSol, sure.notaUzun, 'sine', SES.notaDuzey, sure.notaArasi + sure.notaArasi);
    },
    catladi() {
      ton(SES.catlakBas, SES.catlakBit, sure.catlak, 'square', SES.catlakDuzey);
      ton(SES.notaDo, SES.notaDo, sure.nota, 'sine', SES.notaDuzey, sure.notaArasi);
      ton(SES.notaMi, SES.notaMi, sure.notaUzun, 'sine', SES.notaDuzey, sure.notaArasi + sure.notaArasi);
    },
    patladi() {
      gurultu(sure.patlama, SES.patlamaGurultu, SES.patlamaSuzgec);
      ton(SES.patlamaBas, SES.patlamaBit, sure.patlama, 'sawtooth', SES.patlamaDuzey);
      ton(SES.patlamaAltBas, SES.patlamaAltBit, sure.patlama, 'triangle', SES.patlamaAltDuzey, sure.kuyruk);
    }
  };

  return {
    ayar,
    tokenlar,
    hazirla: ac,
    olay(o) {
      if (!ayar.acik || !hazir) return;
      const cal = ses[o.tur];
      if (cal) cal(o);
    }
  };
}
