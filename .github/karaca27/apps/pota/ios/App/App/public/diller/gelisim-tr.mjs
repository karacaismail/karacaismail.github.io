export function dalgaGelisiminiKaydet(oyun, win) {
  const liste = oyun.dalgaAtislari;
  const atislar = liste.filter(a => a.x !== null);
  const bos = atislar.filter(a => a.oz === 0).length;
  const oz = oyun.oz - oyun.oncekiHedef;
  const hedef = oyun.hedefOz - oyun.oncekiHedef;
  const isabet = atislar.length ? 1 - bos / atislar.length : 0;
  window.KG?.finish({
    slug: 'pota', context: `Dalga ${oyun.dalga}`, score: oz, unit: 'öz', win,
    skill: Math.round(75 * Math.min(1, oz / Math.max(1, hedef)) + 25 * isabet),
    metrics: { 'Hedef': hedef, 'Atış': atislar.length, 'Boş atış': bos, 'Sarsma': liste.length - atislar.length,
      'En iyi atış': Math.max(0, ...atislar.map(a => a.oz)), 'En uzun zincir': oyun.dalgaEnUzunZincir,
      'Atış başına öz': +(atislar.reduce((n, a) => n + a.oz, 0) / Math.max(1, atislar.length)).toFixed(1) },
    steps: liste.map((a, i) => `${i + 1}. ${a.x === null ? 'Sarsma' : 'Soldan %' + a.x} · ${a.oz} öz · ${a.zincir} zincir`),
    tip: bos ? 'Atıştan önce eş taşı bulun ve önizlemede birleşme noktasını kontrol edin.'
      : 'Daha uzun zincir için birleşen taşın yanına bir üst seviyedeki taşı getirin.',
  });
}
