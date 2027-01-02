// Rüzgâr ve kayma da rota uzunluğuna girer. Uzun turlarda başlangıç ve bitişi koruyarak örnekle.
export function rotaOlayi(r, o, d) {
  if (!window.KG) return;
  const slug = 'monster-maze-3d';
  if (!r.basladi) {
    window.KG.begin(slug);
    r.basladi = true;
  }
  if (['adim', 'kayma-adim', 'ruzgar'].includes(o.tur)) {
    r.adim++;
    r.son = [o.c, o.r];
    if (r.adim % r.aralik === 0) r.noktalar.push(r.son);
    if (r.noktalar.length > 499) {
      r.noktalar = r.noktalar.filter((_, i) => i % 2 === 0);
      r.aralik *= 2;
    }
    const tur = o.tur === 'adim' ? 'Adım' : o.tur === 'ruzgar' ? 'Rüzgâr' : 'Kayma';
    r.olaylar.push(`${r.adim}. ${tur} (${o.c}, ${o.r})`);
  }
  if (o.tur === 'tas') r.olaylar.push(`Taş ${o.toplanan}/${d.toplamTas}`);
  if (o.tur === 'hasar') r.olaylar.push(`${o.neden === 'lav' ? 'Lav' : 'Duvar'} · ${o.kalan} can kaldı`);
  if (r.olaylar.length > 100) r.olaylar.shift();
  if (o.tur !== 'kazandi' && o.tur !== 'bitti') return;
  if (r.adim % r.aralik) r.noktalar.push(r.son);
  const context = `Bölüm ${d.idx + 1}`;
  const onceki = window.KG.get(slug).best[context];
  const acik = d.grid.reduce((n, satir) => n + satir.filter(v => v !== 1).length, 0);
  const kesif = Math.round(100 * d.gezilen.size / acik);
  const verim = (d.gezilen.size - 1) / Math.max(1, r.adim);
  const metrics = {
    'Keşif (%)': kesif, 'Hasar': d.hasarSayisi, 'Taş': `${d.tas}/${d.toplamTas}`,
    'Süre (sn)': +(d.sureMs / 1000).toFixed(2), 'Tekrar geçiş': r.adim + 1 - d.gezilen.size,
  };
  if (onceki) {
    metrics['Önceki en kısa rota'] = onceki.score;
    if (d.kazandi) metrics['Adım farkı'] = r.adim - onceki.score;
  }
  window.KG.finish({
    slug, context, score: r.adim, unit: 'adım', lower: true, win: d.kazandi,
    skill: Math.round(40 * Number(d.kazandi) + 25 * verim + 20 * d.tas / Math.max(1, d.toplamTas) + 15 * d.can / d.azamiCan),
    metrics, steps: r.olaylar,
    path: r.noktalar.map(([x, y]) => [x / (d.cols - 1), y / (d.rows - 1)]),
    tip: d.hasarSayisi ? 'Hasar aldığınız yerde durup bir sonraki geçişi kontrol edin.'
      : verim < 1 ? 'Aynı hücreye döndüğünüz ayrımı haritada bulun ve diğer yolu deneyin.'
      : 'Kapıya giderken bütün taşları toplayıp süre hedefini geçmeyi deneyin.',
  });
}
