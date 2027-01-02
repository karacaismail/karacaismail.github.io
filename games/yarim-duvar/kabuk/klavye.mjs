// Tek merkezi klavye modu. Mod kapalı başlar. Yalnız Tab ve Shift+Tab açar.
// pointerdown ve touchstart kapatır. Odak göstergesi [data-klavye] altında :focus-visible ile çizilir.
export function klavyeModuKur(pencere = globalThis) {
  const kok = pencere.document.documentElement
  const ac = (olay) => { if (olay.key === 'Tab') kok.setAttribute('data-klavye', '') }
  const kapat = () => kok.removeAttribute('data-klavye')
  pencere.addEventListener('keydown', ac, true)
  pencere.addEventListener('pointerdown', kapat, true)
  pencere.addEventListener('touchstart', kapat, {capture: true, passive: true})
  return () => {
    pencere.removeEventListener('keydown', ac, true)
    pencere.removeEventListener('pointerdown', kapat, true)
    pencere.removeEventListener('touchstart', kapat, {capture: true})
  }
}
