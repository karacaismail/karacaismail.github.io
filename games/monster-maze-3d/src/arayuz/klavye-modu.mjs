// Merkezi klavye modu. Odak göstergesi yalnız bu mod açıkken görünür.
// Mod kapalı başlar. Yalnız Tab ve Shift+Tab açar. pointerdown ve touchstart kapatır.
export function klavyeModuKur(kok = document.documentElement) {
  const ac = (e) => { if (e.key === 'Tab') kok.setAttribute('data-klavye', ''); };
  const kapat = () => kok.removeAttribute('data-klavye');
  window.addEventListener('keydown', ac, true);
  window.addEventListener('pointerdown', kapat, true);
  window.addEventListener('touchstart', kapat, { capture: true, passive: true });
  return { acikMi: () => kok.hasAttribute('data-klavye') };
}
