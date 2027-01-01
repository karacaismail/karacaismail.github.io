// Odak göstergesi yalnız Tab veya Shift+Tab ile gezilirken açılır. İşaretçi ve dokunma kapatır.
const kok = document.documentElement;
addEventListener(
  'keydown',
  (olay) => {
    if (olay.key === 'Tab') kok.dataset.klavye = '';
  },
  true
);

for (const tur of ['pointerdown', 'touchstart']) {
  addEventListener(
    tur,
    () => {
      delete kok.dataset.klavye;
    },
    { capture: true, passive: true }
  );
}
