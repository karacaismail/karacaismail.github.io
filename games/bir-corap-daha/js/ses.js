// Kısa prosedürel Web Audio sesleri ve titreşim. Müzik yoktur.
// Ses kapalıysa titreşim de kapalıdır.

export function sesOlustur(acik = true) {
  let baglam = null;
  let sonCarpma = 0;
  const ayar = { acik };

  function ac() {
    if (!ayar.acik) return null;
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

  function ton(bas, bit, sure, tur, kazanc, gecikme = 0) {
    const a = ac();
    if (!a) return;
    const t = a.currentTime + gecikme;
    const osc = a.createOscillator();
    const kz = a.createGain();
    osc.type = tur;
    osc.frequency.setValueAtTime(bas, t);
    if (bit !== bas) osc.frequency.exponentialRampToValueAtTime(Math.max(30, bit), t + sure);
    kz.gain.setValueAtTime(0.0008, t);
    kz.gain.exponentialRampToValueAtTime(kazanc, t + 0.01);
    kz.gain.exponentialRampToValueAtTime(0.0008, t + sure);
    osc.connect(kz);
    kz.connect(a.destination);
    osc.start(t);
    osc.stop(t + sure + 0.02);
  }

  function titret(desen) {
    if (!ayar.acik || typeof navigator.vibrate !== 'function') return;
    try {
      navigator.vibrate(desen);
    } catch {
      /* titreşim yoksa sessiz geç */
    }
  }

  return {
    ayar,
    hazirla: ac,
    olay(o) {
      if (!ayar.acik) return;
      if (o.tur === 'birak') {
        ton(520, 380, 0.06, 'triangle', 0.07);
      } else if (o.tur === 'carpma') {
        const simdi = performance.now();
        if (simdi - sonCarpma < 70) return;
        sonCarpma = simdi;
        const taban = 90 + o.sert * 170;
        ton(taban * 1.4, taban * 0.7, 0.09, o.sert > 0.6 ? 'square' : 'sine', 0.04 + o.siddet * 0.09);
        titret(6 + Math.round(o.siddet * 10));
      } else if (o.tur === 'oturdu') {
        const f = 260 * Math.pow(2, Math.min(1.3, o.oran) * 0.9);
        ton(f, f, 0.12, 'sine', 0.06);
      } else if (o.tur === 'dis') {
        ton(900 + o.f * 700, 700 + o.f * 700, 0.03, 'square', 0.03);
      } else if (o.tur === 'kapandi') {
        ton(523, 523, 0.12, 'sine', 0.09);
        ton(784, 784, 0.18, 'sine', 0.09, 0.1);
        titret(14);
      } else if (o.tur === 'catladi') {
        ton(1800, 600, 0.07, 'square', 0.06);
        ton(523, 523, 0.12, 'sine', 0.08, 0.1);
        ton(659, 659, 0.16, 'sine', 0.08, 0.2);
        titret([10, 30, 10]);
      } else if (o.tur === 'patladi') {
        ton(220, 45, 0.35, 'sawtooth', 0.16);
        ton(130, 40, 0.45, 'triangle', 0.18, 0.03);
        titret([40, 30, 60]);
      }
    }
  };
}
