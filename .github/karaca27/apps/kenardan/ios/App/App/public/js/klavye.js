// Tek merkezi klavye modu. Kapalı başlar. Yalnız Tab ve Shift+Tab açar. İşaretçi ve dokunma kapatır.
// Odak göstergesi css/oyun.css içinde [data-klavye] ile :focus-visible birlikteyken görünür.
// Mod açıkken koddan taşınan odak ve pencere kapanınca dönen odak da göstergeyi korur, çünkü mod kapanmaz.
const kok = document.documentElement
const dinleyenler = []

function bildir() {
  for (const f of dinleyenler) f(klavyeModu())
}

addEventListener(
  'keydown',
  (olay) => {
    if (olay.key !== 'Tab' || klavyeModu()) return
    kok.dataset.klavye = ''
    bildir()
  },
  true
)

for (const tur of ['pointerdown', 'touchstart']) {
  addEventListener(
    tur,
    (olay) => {
      // Yalnız gerçek işaretçi kapatır. Koddan üretilen olay modu bozmaz.
      if (!olay.isTrusted || !klavyeModu()) return
      delete kok.dataset.klavye
      bildir()
    },
    { capture: true, passive: true }
  )
}

export const klavyeModu = () => 'klavye' in kok.dataset
export const klavyeDinle = (f) => dinleyenler.push(f)
