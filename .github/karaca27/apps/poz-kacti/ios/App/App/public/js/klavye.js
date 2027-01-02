// Tek merkezi klavye modu. Kapalı başlar. Yalnız Tab ve Shift+Tab açar. İşaretçi ve dokunma kapatır.
// Odak göstergesi css/oyun.css içinde [data-klavye] ile :focus-visible birlikteyken görünür.
const kok = document.documentElement

addEventListener(
  'keydown',
  (olay) => {
    if (olay.key === 'Tab') kok.dataset.klavye = ''
  },
  true
)

for (const tur of ['pointerdown', 'touchstart']) {
  addEventListener(
    tur,
    (olay) => {
      // Yalnız gerçek işaretçi kapatır. Koddan üretilen olay modu bozmaz.
      if (olay.isTrusted) delete kok.dataset.klavye
    },
    { capture: true, passive: true }
  )
}

export const klavyeModu = () => 'klavye' in kok.dataset
