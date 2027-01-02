// Girdi: klavye, yön düğmeleri ve kaydırma. Hepsi aynı bas ve birak çağrısına iner.
// Yön düğmelerinin görünmesi ekran genişliğine değil, dokunma girişinin varlığına bağlıdır.
const TUS_YON = {
  arrowup: 'yukari', w: 'yukari',
  arrowdown: 'asagi', s: 'asagi',
  arrowleft: 'sol', a: 'sol',
  arrowright: 'sag', d: 'sag',
};
const KAYDIRMA_ESIGI = 24; // CSS px

export function girdiKur({ tuvalKabi, yonDugmeleri, bas, birak, hepsiniBirak, duraklat, geri, girdiTuruDegisti, etkinMi }) {
  const kok = document.documentElement;
  const basiliTus = new Set();
  let tur = null;

  const turAyarla = (yeni) => {
    if (yeni === 'dokunma') kok.setAttribute('data-dokunma', '');
    if (tur === yeni) return;
    tur = yeni;
    girdiTuruDegisti(yeni);
  };

  const dokunmaVar = (navigator.maxTouchPoints || 0) > 0
    || 'ontouchstart' in window
    || (window.matchMedia && window.matchMedia('(any-pointer: coarse)').matches);
  turAyarla(dokunmaVar ? 'dokunma' : 'klavye');

  // ---- Klavye ----
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tus = e.key.toLowerCase();
    if (tus === 'escape') { e.preventDefault(); geri(); return; }
    if (!etkinMi()) {
      if (tus === 'p') duraklat();
      return;
    }
    if (tus === 'p') { duraklat(); return; }
    const yon = TUS_YON[tus];
    if (!yon) return;
    e.preventDefault();
    if (e.repeat || basiliTus.has(tus)) return; // tekrarı oyun kendi saatinden üretir
    basiliTus.add(tus);
    turAyarla('klavye');
    bas(yon);
  });
  window.addEventListener('keyup', (e) => {
    const tus = e.key.toLowerCase();
    basiliTus.delete(tus);
    const yon = TUS_YON[tus];
    if (yon) birak(yon);
  });

  const sifirla = () => {
    basiliTus.clear();
    yonDugmeleri.querySelectorAll('.basili').forEach((d) => d.classList.remove('basili'));
    kaydirma = null;
    hepsiniBirak();
  };
  window.addEventListener('blur', sifirla);
  document.addEventListener('visibilitychange', () => { if (document.hidden) sifirla(); });

  // ---- Yön düğmeleri ----
  for (const dugme of yonDugmeleri.querySelectorAll('[data-yon]')) {
    const yon = dugme.dataset.yon;
    let isaretci = null;
    dugme.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      e.preventDefault();
      isaretci = e.pointerId;
      try { dugme.setPointerCapture(e.pointerId); } catch { /* yapay olayda yakalama yok */ }
      dugme.classList.add('basili');
      if (e.pointerType === 'touch') turAyarla('dokunma');
      if (etkinMi()) bas(yon);
    });
    const kaldir = (e) => {
      if (isaretci === null || (e.pointerId !== undefined && e.pointerId !== isaretci)) return;
      isaretci = null;
      dugme.classList.remove('basili');
      birak(yon);
    };
    dugme.addEventListener('pointerup', kaldir);
    dugme.addEventListener('pointercancel', kaldir);
    dugme.addEventListener('lostpointercapture', kaldir);
    dugme.addEventListener('contextmenu', (e) => e.preventDefault());
    // Klavye ve ekran okuyucu: Enter ve boşluk tek adım attırır.
    dugme.addEventListener('click', (e) => {
      if (e.detail === 0 && etkinMi()) { bas(yon); birak(yon); }
    });
  }

  // ---- Kaydırma (tek işaretçi seçeneği: yön düğmeleri) ----
  let kaydirma = null;
  tuvalKabi.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.pointerType === 'touch') turAyarla('dokunma');
    kaydirma = { id: e.pointerId, x: e.clientX, y: e.clientY, yon: null };
  });
  tuvalKabi.addEventListener('pointermove', (e) => {
    if (!kaydirma || e.pointerId !== kaydirma.id || !etkinMi()) return;
    const dx = e.clientX - kaydirma.x, dy = e.clientY - kaydirma.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < KAYDIRMA_ESIGI) return;
    const yon = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'sag' : 'sol') : (dy > 0 ? 'asagi' : 'yukari');
    kaydirma.x = e.clientX; kaydirma.y = e.clientY;
    // Aynı yönde sürüklemeye devam etmek yeni basış sayılmaz: basılı tutma gibi davranır.
    if (kaydirma.yon === yon) return;
    if (kaydirma.yon) birak(kaydirma.yon);
    kaydirma.yon = yon;
    bas(yon);
  });
  const kaydirmaBitti = (e) => {
    if (!kaydirma || e.pointerId !== kaydirma.id) return;
    if (kaydirma.yon) birak(kaydirma.yon);
    kaydirma = null;
  };
  tuvalKabi.addEventListener('pointerup', kaydirmaBitti);
  tuvalKabi.addEventListener('pointercancel', kaydirmaBitti);

  return { tur: () => tur, sifirla };
}
