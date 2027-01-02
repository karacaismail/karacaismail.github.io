// Poz Kaçtı! duyulur ritim. Karakterin sıçrayışının başladığı anları verir.
// Bu dosya DOM, ses ve saat bilmez. Kare hızından bağımsızdır: (bas, son] aralığı art arda verilirse
// her sıçrayış tam bir kez döner. Sahte hâlin sıçrayışı da görünür bir sıçrayıştır ve aynı sesi verir.
// Ses hangi hâlin geçerli olduğunu söylemez. O bilgi ekranda şapkayla verilir.
import { SABITLER, pencereler } from './kural.mjs'

/**
 * bas < an <= son aralığında başlayan sıçrayışlar: [{ i, an }], ana göre sıralı.
 * cekilen: alınmış çekim sayısı. Çekilen karakter donmuştur ve ses vermez.
 * bonus true ise yalnız martı (i === 3) dinlenir.
 */
export function ritimOlaylari(sahne, bas, son, { bonus = false, cekilen = 0 } = {}) {
  const olaylar = []
  if (!(son > bas)) return olaylar
  const adet = SABITLER.HEDEFLER.length
  const sutunlar = bonus ? (cekilen > adet ? [] : [adet]) : [...Array(adet).keys()].filter((i) => i >= cekilen)
  for (const i of sutunlar) {
    for (const sahte of [false, true]) {
      // pencereler() aralığa değen pencereleri verir. Başlangıcı aralıkta olanlar seçilir.
      for (const w of pencereler(sahne, i, bas, son + 1, { sahte })) if (w.bas > bas && w.bas <= son) olaylar.push({ i, an: w.bas })
    }
  }
  return olaylar.sort((a, b) => a.an - b.an || a.i - b.i)
}
