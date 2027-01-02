// Yarım Duvar saf arayüz hesapları. DOM, çizim ve ses yoktur: Node içinde de test edilir.
// Kural burada yoktur. Her değer kural/kural.mjs içindeki saf işlevlerden ve js/tokenlar.js tokenlarından türer.
import * as K from '../kural/kural.mjs'
import { T } from './tokenlar.js'

const DG = K.G + 1

/** Puanın iki parçası. Toplam her zaman K.puan ile aynıdır: formül kural modülünde durur. */
export function puanDokumu(durum) {
  const toplam = K.puan(durum)
  const kesim = K.hedefTamam(durum) ? durum.kalan * K.KESIM_PUANI : 0
  return { alan: toplam - kesim, kesim, toplam }
}

/** Hedefe kalan yüzde, yukarı yuvarlı. Ekran eksiği olduğundan küçük göstermez. */
export function hedefeKalan(durum) {
  return K.hedefTamam(durum) ? 0 : Math.ceil(durum.hedef - K.yuzde(durum) - T.oyun.yuvarlamaPayi)
}

/**
 * Tehlike kademesi. mesafeler uzaktan yakına sıralıdır (T.oyun.tehlikeKademe).
 * Dönen toplar dizisi her topun kademesidir (0 uzak). kademe en yakın topunkidir.
 */
export function kademeBul(durum, mesafeler, carpan = 1) {
  const toplar = new Array(durum.topSayisi).fill(0)
  let kademe = 0
  mesafeler.forEach((m, i) => {
    for (const t of K.tehlikedekiToplar(durum, m * carpan)) {
      toplar[t] = i + 1
      kademe = i + 1
    }
  })
  return { kademe, toplar }
}

const yarimMi = (d, cx, cy) =>
  (cx > 0 && d.yatay[cy * K.G + cx - 1] === K.KENAR_YARIM) ||
  (cx < K.G && d.yatay[cy * K.G + cx] === K.KENAR_YARIM) ||
  (cy > 0 && d.dikey[(cy - 1) * DG + cx] === K.KENAR_YARIM) ||
  (cy < K.Y && d.dikey[cy * DG + cx] === K.KENAR_YARIM)

/**
 * Nişandan örülecek duvarın bağlanacağı yarım duvar köşeleri.
 * Yalnız duran geometriyi okur: başlangıç köşesi ve duvarın iki yönde dayanacağı ilk köşe.
 * Topların yeri ve yolu hesaba girmez. bilgi: K.nisanBilgisi sonucu.
 */
export function yarimBagi(durum, nisan, bilgi) {
  const { x, y } = nisan
  const yatay = nisan.eksen === 'y'
  const koseler = [[x, y]]
  if (bilgi.eksi > 0) koseler.push(yatay ? [x - bilgi.eksi, y] : [x, y - bilgi.eksi])
  if (bilgi.arti > 0) koseler.push(yatay ? [x + bilgi.arti, y] : [x, y + bilgi.arti])
  return koseler.filter(([cx, cy]) => yarimMi(durum, cx, cy)).map(([cx, cy]) => ({ x: cx, y: cy }))
}

/** Bir karelik sürükleme için gereken parmak yolu (CSS px). Kare küçükse yol uzar, büyükse 1'e 1 kalır. */
export function surukleAdimi(kare) {
  return Math.max(kare, T.oyun.surukleAdim)
}

/**
 * Büyütecin tuval içindeki yeri. İşaretçiden en az T.buyutec.uzaklik kadar uzakta durur.
 * Önce üst denenir: parmak altını örter, üstünü örtmez. Sığmazsa alt, sol, sağ.
 */
export function buyutecYeri({ en, boy, px, py }) {
  const B = T.buyutec
  const u = B.uzaklik
  const sinir = Math.min(B.boy, en, boy)
  const yonler = [['ust', py - u], ['alt', boy - py - u], ['sol', px - u], ['sag', en - px - u]]
  let secim = yonler.find(([, yer]) => yer >= sinir)
  if (!secim) secim = yonler.reduce((a, b) => (b[1] > a[1] ? b : a))
  const boyut = Math.min(sinir, Math.max(secim[1], B.boyEnAz))
  const sikistir = (v, ust) => Math.min(Math.max(v, 0), Math.max(ust, 0))
  const ortaX = sikistir(px - boyut / 2, en - boyut)
  const ortaY = sikistir(py - boyut / 2, boy - boyut)
  let x = ortaX
  let y = ortaY
  if (secim[0] === 'ust') y = sikistir(py - u - boyut, boy - boyut)
  else if (secim[0] === 'alt') y = sikistir(py + u, boy - boyut)
  else if (secim[0] === 'sol') x = sikistir(px - u - boyut, en - boyut)
  else x = sikistir(px + u, en - boyut)
  return { x, y, boyut }
}

const iki = (n) => String(n).padStart(2, '0')

/** Verilen günle biten son "adet" günün tarihleri, yeniden eskiye. Tarih YYYY-AA-GG biçimindedir. */
export function sonGunler(tarih, adet) {
  const [yil, ay, gun] = tarih.split('-').map(Number)
  const cikti = []
  for (let i = 0; i < adet; i++) {
    const t = new Date(yil, ay - 1, gun - i)
    cikti.push(`${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`)
  }
  return cikti
}

/** Günün turu geçmişi: son günlerde oynanan günler ve o günün rekoru. Oynanmayan gün listeye girmez. */
export function gunlukGecmis(gunluk, tarih, adet) {
  return sonGunler(tarih, adet)
    .filter((t) => gunluk[t])
    .map((t) => ({ tarih: t, puan: gunluk[t].puan }))
}
