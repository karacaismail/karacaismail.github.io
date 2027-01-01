// Salonlar. N normal, G geveze, S sır küpü, X gelin, - boş. Ok yönü gösterir: ^ > v <
import { EN, BOY } from './fisilti.mjs'

const HARF = { '-': 0, N: 1, G: 2, S: 3, X: 4 }
const OK = { '^': 0, '>': 1, v: 2, '<': 3 }

function salon(ad, enIyi, satirlar, tohum = 0) {
  const kare = satirlar.flatMap(s => s.trim().split(/\s+/))
  if (kare.length !== EN * BOY) throw new Error(`${ad}: ${kare.length} hücre var`)
  return { ad, enIyi, tohum, tur: kare.map(k => HARF[k[0]]), yon: kare.map(k => OK[k[1]] ?? 0) }
}

export const hucreAdi = i => 'ABCDE'[i % EN] + (Math.floor(i / EN) + 1)
export const hucreNo = ad => 'ABCDE'.indexOf(ad[0]) + (Number(ad[1]) - 1) * EN

// Uydurma adlar. Gerçek kişi değildir. Her hücrenin adı sabittir.
export const AD = [
  'Nurten Yenge', 'Cemil Dayı', 'Şükran Hala', 'Rıfkı Amca', 'Müzeyyen Teyze',
  'Hayri Enişte', 'Saadet Abla', 'Necmi Dede', 'Feride Nine', 'Kadri Amca',
  'Güllü Hala', 'İlhami Dayı', 'Perihan Teyze', 'Şaban Enişte', 'Nazmiye Yenge',
  'Fikret Abi', 'Hacer Nine', 'Sabri Dede', 'Melahat Abla', 'Tahsin Amca',
  'Zekiye Hala', 'Muhittin Dayı', 'Cavidan Teyze', 'Nihat Enişte', 'Sıdıka Yenge',
  'Bekir Abi', 'Lütfiye Nine', 'Rasim Dede', 'Hamiyet Abla', 'Ziya Amca'
]

// enIyi değerleri coz() ile hesaplandı. Test her çalışmada yeniden doğrular.
export const SALONLAR = [
  salon('Fısılda', 3, [
    '-  -  -  -  X^',
    '-  -  -  -  - ',
    'N> N> N> -  - ',
    '-  -  -  -  - ',
    '-  -  -  -  - ',
    '-  -  -  -  - '
  ]),
  salon('Çevir', 4, [
    '-  -  -  -  - ',
    '-  -  -  -  - ',
    'N> N> X^ -  - ',
    '-  N> N> -  - ',
    '-  -  -  -  - ',
    '-  -  -  -  - '
  ]),
  salon('Geveze', 7, [
    '-  -  N^ -  - ',
    '-  -  N^ -  - ',
    'N< N< Gv N> N>',
    '-  -  X^ -  - ',
    '-  -  -  -  - ',
    '-  -  -  -  - '
  ]),
  salon('Karışık', 16, [
    'Nv N^ N^ G^ N^',
    '-  N^ N< -  G>',
    'Sv N< X^ N> G<',
    'N^ G< Nv N^ Nv',
    'N< Nv S^ Nv Sv',
    'Nv N< -  -  - '
  ]),
  // salonKur(5)
  salon('Kalabalık', 14, [
    'N^ G< N> S> N<',
    '-  N> N^ -  Sv',
    'N< Nv N< -  N^',
    'Nv Nv N> -  Nv',
    'N^ S< N> -  N<',
    'G^ G^ G< X> N<'
  ], 5),
  // salonKur(6)
  salon('Düğüm', 17, [
    'N< N^ Sv -  N>',
    'N^ S< N> Nv Gv',
    'G< Nv G< Gv Nv',
    'N> -  N< N^ N>',
    'S> Nv N^ N> - ',
    '-  X> N> N> - '
  ], 6)
]

// Verilen çözücüyle salonun en iyi sonucunu hesaplar. Çözücü yalnız testte yüklenir.
export const salonCoz = (s, coz) => coz({ tur: [...s.tur], yon: [...s.yon] }).enIyi[3]
