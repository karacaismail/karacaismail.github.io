// Haberin durduğu uçlar. Zincir bittikten sonra bir sonraki planın ipucunu verir.
// Kuralı değiştirmez, yalnız zincir() çıktısını okur.
import { komsu, anlatmaYonleri, BOS, SIR_KUPU } from './fisilti.mjs'

// Dönen dizi: [{ kim, neden, goreli }]
// neden: 'sir-kupu' (duyar, anlatmaz), 'duvar', 'bos' (boş yer), 'duymus' (karşıdaki zaten duymuş).
// goreli: kişinin yüzüne göre yön. 0 ön, 1 sağ, 3 sol. Sır küpünde -1.
// Gelin duyarsa zincir yarıda kesilir. O zaman uç yazılmaz, suçlu gösterilir.
export function duranUclar({ tur, yon }, z) {
  if (!z || z.gelinDuydu) return []
  const uclar = []
  const anlatti = new Set(z.adimlar.filter(a => a.kimden >= 0).map(a => `${a.kimden}:${a.yon}`))
  for (const { kim } of z.adimlar) {
    if (tur[kim] === SIR_KUPU) { uclar.push({ kim, neden: 'sir-kupu', goreli: -1 }); continue }
    for (const d of anlatmaYonleri(tur[kim], yon[kim])) {
      if (anlatti.has(`${kim}:${d}`)) continue
      const h = komsu(kim, d)
      const neden = h < 0 ? 'duvar' : tur[h] === BOS ? 'bos' : 'duymus'
      uclar.push({ kim, neden, goreli: (d - yon[kim] + 4) % 4 })
    }
  }
  return uclar
}

// Her adımda gerçek göndereni koru. Gevezenin dalları tek sıra değildir.
export function fisiltiOzeti(oyun, z, ad, cevrilen, salon, yildiz) {
  const ok = ['↑', '→', '↓', '←']
  const plan = cevrilen.map(i => `${ad[i]} ${ok[oyun.ilkYon[i]]} → ${ok[oyun.yon[i]]}`)
  const steps = [plan.length ? `Plan · ${plan.join(', ')}` : 'Plan · İlk yönler korundu.']
  for (const { kim, kimden, yon } of z.adimlar) {
    steps.push(kimden < 0 ? `İlk fısıltı · ${ad[kim]}` : `${ad[kimden]} ${ok[yon]} ${ad[kim]}`)
  }
  if (z.gelinDuydu) steps.push(`${ad[z.suclu]} ${ok[z.sucluYon]} Gelin`)
  const uc = duranUclar(oyun, z).find(u => u.neden !== 'sir-kupu')
  const score = Math.max(0, z.sonuc)
  return {
    slug: 'gelin-duymasin', context: salon.ad, score, unit: 'kişi', win: !z.gelinDuydu,
    skill: Math.round(100 * score / salon.enIyi), steps,
    metrics: { 'İlk kişi': ad[oyun.fisilti], 'Yönü değişen': plan.length, 'Duyan davetli': z.adimlar.length,
      'Suçlu': z.gelinDuydu ? ad[z.suclu] : 'Yok', 'Yıldız': yildiz },
    tip: z.gelinDuydu ? `${ad[z.suclu]} için gelini görüş alanının dışında bırakan bir yön seçin.`
      : score === salon.enIyi ? 'Aynı sayıya farklı bir başlangıçla ulaşmayı deneyin.'
      : uc ? `${ad[uc.kim]} için henüz duymayan bir komşuya giden yönü deneyin.`
      : 'Sır küpünden önceki kişiyi başka bir komşuya çevirin.'
  }
}
