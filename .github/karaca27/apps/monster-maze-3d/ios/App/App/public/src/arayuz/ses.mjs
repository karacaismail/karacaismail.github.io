// Ses: Web Audio ile üretilir, dosya indirilmez. Her olayın kendi sesi vardır.
// Ses bağlamı ilk kullanıcı hareketinde açılır.
const TARIF = {
  adim:    (c, t) => ton(c, t, 'sine', 210, 150, 0.05, 0.07),
  tas:     (c, t) => { ton(c, t, 'sine', 620, 1240, 0.11, 0.16); ton(c, t + 0.07, 'triangle', 930, 1560, 0.07, 0.14); },
  carpma:  (c, t) => ton(c, t, 'square', 130, 55, 0.12, 0.16),
  lav:     (c, t) => { ton(c, t, 'sawtooth', 190, 60, 0.12, 0.28); gurultu(c, t, 900, 0.06, 0.25); },
  kayma:   (c, t) => ton(c, t, 'sine', 1400, 520, 0.05, 0.32),
  ruzgar:  (c, t) => gurultu(c, t, 1600, 0.09, 0.38),
  kapi:    (c, t) => ton(c, t, 'sine', 330, 660, 0.06, 0.5),
  kazanma: (c, t) => [392, 494, 587, 784].forEach((f, i) => ton(c, t + i * 0.11, 'triangle', f, f, 0.11, 0.3)),
  bitti:   (c, t) => [330, 262, 196].forEach((f, i) => ton(c, t + i * 0.16, 'sine', f, f * 0.94, 0.1, 0.3)),
  dugme:   (c, t) => ton(c, t, 'sine', 520, 520, 0.03, 0.05),
};

function ton(c, t, tur, f0, f1, siddet, sure) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = tur;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + sure);
  g.gain.setValueAtTime(siddet, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + sure);
  o.connect(g); g.connect(c.destination);
  o.start(t); o.stop(t + sure + 0.02);
}

let gurultuTamponu = null;
function gurultu(c, t, kesim, siddet, sure) {
  if (!gurultuTamponu) {
    gurultuTamponu = c.createBuffer(1, Math.floor(c.sampleRate * 0.5), c.sampleRate);
    const v = gurultuTamponu.getChannelData(0);
    let tohum = 1234567;
    for (let i = 0; i < v.length; i++) { tohum = (tohum * 16807) % 2147483647; v[i] = (tohum / 2147483647) * 2 - 1; }
  }
  const k = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  k.buffer = gurultuTamponu;
  f.type = 'bandpass'; f.frequency.setValueAtTime(kesim, t); f.Q.value = 0.8;
  g.gain.setValueAtTime(0.001, t);
  g.gain.exponentialRampToValueAtTime(siddet, t + sure * 0.3);
  g.gain.exponentialRampToValueAtTime(0.001, t + sure);
  k.connect(f); f.connect(g); g.connect(c.destination);
  k.start(t); k.stop(t + sure + 0.02);
}

export function sesKur({ acikMi, gunluk }) {
  let baglam = null;
  const ac = () => {
    try {
      if (!baglam) {
        const Tur = window.AudioContext || window.webkitAudioContext;
        if (Tur) baglam = new Tur();
      }
      if (baglam && baglam.state === 'suspended') baglam.resume().catch(() => {});
    } catch { baglam = null; }
  };
  return {
    ac,
    cal(ad) {
      if (!acikMi() || !TARIF[ad]) return;
      if (gunluk) gunluk.push(ad);
      if (!baglam || baglam.state !== 'running') return;
      try { TARIF[ad](baglam, baglam.currentTime); } catch { /* ses çalınamazsa oyun sürer */ }
    },
    sustur() { if (baglam && baglam.state === 'running') baglam.suspend().catch(() => {}); },
  };
}
