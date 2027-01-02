// Prosedürel ses ve titreşim katmanı. Olay deseni saf veridir ve testlidir.
// Ses ve titreşim kapalıyken arka uca hiçbir çağrı yapılmaz. Uygulama arka plana geçince ses durur.
const PENTATONIK = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

function nota(indeks) {
  return PENTATONIK[Math.max(0, Math.min(PENTATONIK.length - 1, indeks))];
}

// Bir oyun olayını ses tonlarına ve titreşim desenine çevirir. Çalınacak bir şey yoksa null döner.
// yerel: yerel uygulamada platform köprüsüne verilecek darbe gücü.
export function olayDeseni(olay) {
  if (!olay) return null;
  const adim = olay.adim || 0;
  const seviye = olay.seviye || 1;

  if (olay.tur === 'birak') {
    return {
      ad: 'birak',
      tonlar: [{ basFrekans: 240, bitFrekans: 155, sure: 0.08, tur: 'triangle', kazanc: 0.09 }],
      titresim: 8,
      yerel: 'LIGHT'
    };
  }

  if (olay.tur === 'muhur') {
    const n = nota(adim);
    const tonlar = [{ basFrekans: n * 1.5, bitFrekans: n * 1.52, sure: 0.16, tur: 'sine', kazanc: 0.1 }];
    if (adim >= 3) {
      tonlar.push({ basFrekans: n * 2, bitFrekans: n * 2.02, sure: 0.14, tur: 'sine', kazanc: 0.06, gecikme: 0.05 });
      return { ad: 'muhur_zincir', tonlar, titresim: [10, 14, 16], yerel: 'MEDIUM' };
    }
    return { ad: 'muhur', tonlar, titresim: 12, yerel: 'LIGHT' };
  }

  if (olay.tur === 'birlesme') {
    const n = nota(adim + seviye - 1);
    const tonlar = [
      { basFrekans: n * 0.85, bitFrekans: n * 1.25, sure: 0.2, tur: 'triangle', kazanc: 0.15 },
      { basFrekans: n * 1.5, bitFrekans: n * 1.5, sure: 0.15, tur: 'sine', kazanc: 0.07 }
    ];
    const zincir = adim >= 3;
    const buyuk = seviye >= 4;
    if (zincir) {
      // Zincir uzadıkça yükselen kısa arpej. Her basamak bir nota ekler.
      const ek = Math.min(4, adim - 2);
      for (let i = 1; i <= ek; i++) {
        const f = nota(adim + seviye - 1 + i * 2);
        tonlar.push({ basFrekans: f, bitFrekans: f * 1.01, sure: 0.12, tur: 'sine', kazanc: 0.08, gecikme: 0.055 * i });
      }
    }
    if (buyuk) {
      // Büyük taş: derin gövde sesi ve uzun tını.
      tonlar.push({ basFrekans: 98, bitFrekans: 49, sure: 0.42, tur: 'triangle', kazanc: 0.2 });
      tonlar.push({ basFrekans: n * 2, bitFrekans: n * 2.02, sure: 0.5, tur: 'sine', kazanc: 0.06, gecikme: 0.08 });
    }
    if (zincir && buyuk) return { ad: 'buyuk_zincir', tonlar, titresim: [18, 16, 18, 16, 48], yerel: 'HEAVY' };
    if (buyuk) return { ad: 'buyuk_birlesme', tonlar, titresim: [34, 26, 52], yerel: 'HEAVY' };
    if (zincir) return { ad: 'zincir', tonlar, titresim: [14, 16, 14, 16, 22], yerel: 'MEDIUM' };
    return { ad: 'birlesme', tonlar, titresim: seviye >= 3 ? [16, 22, 26] : 18, yerel: seviye >= 3 ? 'MEDIUM' : 'LIGHT' };
  }

  if (olay.tur === 'sarsma' || olay.tur === 'sok') {
    return {
      ad: olay.tur,
      tonlar: [{ basFrekans: 118, bitFrekans: 52, sure: 0.22, tur: 'triangle', kazanc: 0.18 }],
      titresim: [22, 26, 32],
      yerel: 'MEDIUM'
    };
  }

  if (olay.tur === 'dalga_tamam') {
    return {
      ad: 'dalga_tamam',
      tonlar: [523.25, 659.25, 783.99].map((f, i) => ({
        basFrekans: f,
        bitFrekans: f * 1.02,
        sure: 0.2,
        tur: 'sine',
        kazanc: 0.11,
        gecikme: i * 0.07
      })),
      titresim: [18, 30, 24],
      yerel: 'MEDIUM'
    };
  }

  if (olay.tur === 'kayip') {
    return {
      ad: 'kayip',
      tonlar: [392, 329.63, 261.63].map((f, i) => ({
        basFrekans: f,
        bitFrekans: f * 0.94,
        sure: 0.26,
        tur: 'triangle',
        kazanc: 0.12,
        gecikme: i * 0.16
      })),
      titresim: [40, 60, 40],
      yerel: 'HEAVY'
    };
  }

  if (olay.tur === 'iptal') {
    return {
      ad: 'iptal',
      tonlar: [{ basFrekans: 320, bitFrekans: 210, sure: 0.09, tur: 'sine', kazanc: 0.08 }],
      titresim: 6,
      yerel: 'LIGHT'
    };
  }

  if (olay.tur === 'bos_atis') {
    return {
      ad: 'bos_atis',
      tonlar: [{ basFrekans: 150, bitFrekans: 110, sure: 0.12, tur: 'sine', kazanc: 0.07 }],
      titresim: null,
      yerel: null
    };
  }

  if (olay.tur === 'ayiklama') {
    return {
      ad: 'ayiklama',
      tonlar: [{ basFrekans: 520, bitFrekans: 180, sure: 0.24, tur: 'sine', kazanc: 0.07 }],
      titresim: [10, 40, 10],
      yerel: 'LIGHT'
    };
  }

  if (olay.tur === 'dalga_basi' && olay.kip === 'sinav') {
    return {
      ad: 'sinav_basi',
      tonlar: [
        { basFrekans: 146.83, bitFrekans: 138, sure: 0.34, tur: 'triangle', kazanc: 0.13 },
        { basFrekans: 110, bitFrekans: 104, sure: 0.44, tur: 'triangle', kazanc: 0.13, gecikme: 0.18 }
      ],
      titresim: [30, 50, 30],
      yerel: 'MEDIUM'
    };
  }

  if (olay.tur === 'dalga_basi' && olay.kip === 'odul') {
    return {
      ad: 'odul_basi',
      tonlar: [659.25, 880, 1046.5].map((f, i) => ({
        basFrekans: f,
        bitFrekans: f,
        sure: 0.14,
        tur: 'sine',
        kazanc: 0.08,
        gecikme: i * 0.06
      })),
      titresim: 14,
      yerel: 'LIGHT'
    };
  }

  return null;
}

// Tarayıcı arka ucu: Web Audio ve titreşim. Ses bağlamı yalnız ilk ton çalınırken açılır.
function webArkaUcu() {
  let ctx = null;

  function baglamAc() {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  return {
    tonCal({ basFrekans, bitFrekans, sure = 0.14, tur = 'sine', kazanc = 0.12, gecikme = 0 }) {
      const a = baglamAc();
      if (!a) return;
      const bas = a.currentTime + gecikme;
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.type = tur;
      osc.frequency.setValueAtTime(basFrekans, bas);
      if (bitFrekans && bitFrekans !== basFrekans) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, bitFrekans), bas + sure);
      }
      gain.gain.setValueAtTime(0.001, bas);
      gain.gain.exponentialRampToValueAtTime(kazanc, bas + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, bas + sure);
      osc.connect(gain);
      gain.connect(a.destination);
      osc.start(bas);
      osc.stop(bas + sure + 0.01);
    },
    titret(desen) {
      if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
      try {
        navigator.vibrate(desen);
      } catch {
        // Titreşim desteklenmiyorsa oyun sessizce sürer.
      }
    },
    durdur() {
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    },
    surdur() {
      // Bağlam bir sonraki ton çalınırken yeniden açılır.
    }
  };
}

// titretici verilirse titreşim ona gider (yerel köprü). Verilmezse tarayıcı titreşimi kullanılır.
export function duyuMotoruOlustur({ ses = true, titresim = true, arka = null, titretici = null } = {}) {
  const ayar = { ses, titresim };
  const arkaUc = arka || webArkaUcu();
  let duraklatildi = false;

  return {
    ayar,
    olayIsle(olay) {
      if (duraklatildi) return;
      if (!ayar.ses && !ayar.titresim) return;
      const desen = olayDeseni(olay);
      if (!desen) return;
      if (ayar.ses) {
        for (const ton of desen.tonlar) arkaUc.tonCal(ton);
      }
      if (ayar.titresim && desen.titresim) (titretici || arkaUc.titret)(desen.titresim, desen.yerel);
    },
    durdur() {
      duraklatildi = true;
      arkaUc.durdur?.();
    },
    surdur() {
      duraklatildi = false;
      arkaUc.surdur?.();
    },
    get duraklatildi() {
      return duraklatildi;
    }
  };
}
