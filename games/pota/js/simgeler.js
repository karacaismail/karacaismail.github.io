// Mühür simgeleri: 24 birimlik kare içinde tek yol verisi. Canvas ve DOM aynı çizimi kullanır.
// Sistem emoji yazı tipine bağlı değildir, her platformda aynı görünür. İçerik verisindeki sembol alanı değişmez.
export const MUHUR_SIMGE_YOLU = {
  bakir_can:
    'M12 2.5a1.6 1.6 0 0 1 1.6 1.6v.7A6.4 6.4 0 0 1 18.4 11v4.2l2.1 3.3H3.5l2.1-3.3V11a6.4 6.4 0 0 1 4.8-6.2v-.7A1.6 1.6 0 0 1 12 2.5zM9.6 19.6h4.8a2.4 2.4 0 0 1-4.8 0z',
  prizma_civisi: 'M12 1.8 21.4 12 12 22.2 2.6 12zM12 6.6 7 12l5 5.4 5-5.4z',
  koruk_halkasi: 'M12 2.5 20 10.5h-4.6V15H8.6v-4.5H4zM8.6 16.6h6.8v2.2H8.6zM8.6 20h6.8v1.6H8.6z',
  cekim_pimi:
    'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.8a7.2 7.2 0 1 1 0 14.4 7.2 7.2 0 0 1 0-14.4zM10.8 7.2h2.4v3.6h3.6v2.4h-3.6v3.6h-2.4v-3.6H7.2v-2.4h3.6z',
  altin_cember:
    'M12 7.4a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2zM10.9 1.4h2.2v4h-2.2zM10.9 18.6h2.2v4h-2.2zM1.4 10.9h4v2.2h-4zM18.6 10.9h4v2.2h-4zM3.7 5.3l1.6-1.6 2.8 2.8-1.6 1.6zM15.9 17.5l1.6-1.6 2.8 2.8-1.6 1.6zM3.7 18.7l2.8-2.8 1.6 1.6-2.8 2.8zM15.9 6.5l2.8-2.8 1.6 1.6-2.8 2.8z'
};

// DOM için satır içi SVG. Süs öğesidir, adı yanındaki metin taşır.
export function muhurSimgeSvg(kod) {
  const yol = MUHUR_SIMGE_YOLU[kod];
  if (!yol) return '';
  return `<svg class="muhur-simge" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="${yol}"/></svg>`;
}

// Yıldız göstergesi: dolu ya da boş. Anlam yanındaki metinle de verilir.
const YILDIZ_YOLU = 'M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9z';
export function yildizSvg(dolu) {
  return `<svg class="yildiz-simge${dolu ? ' yildiz-dolu' : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${YILDIZ_YOLU}"/></svg>`;
}
