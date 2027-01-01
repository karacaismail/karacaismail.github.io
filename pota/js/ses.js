// Prosedürel Web Audio ses sentezleyici ve işletim sistemi titreşim katmanı
const PENTATONIK = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function duyuMotoruOlustur({ ses = true, titresim = true } = {}) {
  let ctx = null;
  const ayar = { ses, titresim };

  function baglamAc() {
    if (!ayar.ses || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function titret(desen) {
    if (!ayar.titresim || typeof navigator === 'undefined') return;
    const capHaptics = window.Capacitor?.Plugins?.Haptics;
    if (capHaptics?.impact) {
      capHaptics.impact({ style: Array.isArray(desen) ? 'MEDIUM' : 'LIGHT' }).catch(() => {});
      return;
    }
    if (typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(desen);
      } catch {}
    }
  }

  function tonCal({ basFrekans, bitFrekans, sure = 0.14, tur = 'sine', kazanc = 0.12 }) {
    const a = baglamAc();
    if (!a) return;
    const simdi = a.currentTime;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = tur;
    osc.frequency.setValueAtTime(basFrekans, simdi);
    if (bitFrekans && bitFrekans !== basFrekans) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, bitFrekans), simdi + sure);
    }
    gain.gain.setValueAtTime(0.001, simdi);
    gain.gain.exponentialRampToValueAtTime(kazanc, simdi + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, simdi + sure);
    osc.connect(gain);
    gain.connect(a.destination);
    osc.start(simdi);
    osc.stop(simdi + sure + 0.01);
  }

  return {
    ayar,
    olayIsle(olay) {
      if (olay.tur === 'birak') {
        tonCal({ basFrekans: 240, bitFrekans: 155, sure: 0.08, tur: 'triangle', kazanc: 0.09 });
        titret(8);
      } else if (olay.tur === 'muhur') {
        const nota = PENTATONIK[Math.min(PENTATONIK.length - 1, olay.adim || 0)];
        tonCal({ basFrekans: nota * 1.5, bitFrekans: nota * 1.52, sure: 0.16, tur: 'sine', kazanc: 0.1 });
        titret(12);
      } else if (olay.tur === 'birlesme') {
        const indeks = Math.min(PENTATONIK.length - 1, (olay.adim || 0) + (olay.seviye || 1) - 1);
        const nota = PENTATONIK[indeks];
        tonCal({ basFrekans: nota * 0.85, bitFrekans: nota * 1.25, sure: 0.2, tur: 'triangle', kazanc: 0.15 });
        tonCal({ basFrekans: nota * 1.5, bitFrekans: nota * 1.5, sure: 0.15, tur: 'sine', kazanc: 0.07 });
        titret(olay.seviye >= 3 ? [16, 22, 26] : 18);
      } else if (olay.tur === 'sarsma' || olay.tur === 'sok') {
        tonCal({ basFrekans: 118, bitFrekans: 52, sure: 0.22, tur: 'triangle', kazanc: 0.18 });
        titret([22, 26, 32]);
      } else if (olay.tur === 'dalga_tamam') {
        [523.25, 659.25, 783.99].forEach((f, i) => {
          setTimeout(() => tonCal({ basFrekans: f, bitFrekans: f * 1.02, sure: 0.2, tur: 'sine', kazanc: 0.11 }), i * 70);
        });
        titret([18, 30, 24]);
      }
    }
  };
}
