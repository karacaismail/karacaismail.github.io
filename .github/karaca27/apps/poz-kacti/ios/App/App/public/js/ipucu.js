// Bırakma ipucunun durum makinesi. DOM, saat ve kayıt bilmez. Aynı girdi aynı çıktıyı verir.
//
// Durum (kayıtta saklanır): 'yok' henüz gerekmedi, 'goster' hazır ekranında görünür, 'bitti' kalıcı olarak kapandı.
// İz (yalnız süren deneme için): oyuncu hiç bıraktı mı, son çekimden beri çizgi ne kadar bekledi.
//   yok    -> goster : oyuncu bir çekimi hiç bırakmadan kaybetti.
//   goster -> bitti  : oyuncu bırakıp bekleyerek geçerli bir poz aldı.
// Adım adım modunda "bırakmak" Bekle adımıdır. Aynı makine iki modda da çalışır.
import { SABITLER } from '../kural/kural.mjs'

// Bekleme sayılması için çizginin en az bir adım (0,1 sn) durmuş olması gerekir.
const BEKLEME_EN_AZ = SABITLER.ADIM

export const izBaslat = () => ({ birakti: false, bekleme: 0 })

/** Zaman ms kadar ilerledi. basili false ise çizgi durdu, dünya aktı. */
export function izIlerle(iz, ms, basili) {
  if (basili || !(ms > 0)) return iz
  return { birakti: true, bekleme: iz.bekleme + ms }
}

/** Bir çekim alındı. Bekleyerek alınan geçerli poz ipucunu kalıcı olarak kapatır. */
export function izCekim(ipucu, iz, gecerli) {
  const ogrendi = gecerli && iz.bekleme >= BEKLEME_EN_AZ
  return { ipucu: ogrendi ? 'bitti' : ipucu, iz: { birakti: iz.birakti, bekleme: 0 } }
}

/** Ana çekim bitti. Hiç bırakmadan kaybeden oyuncu bir sonraki hazır ekranında ipucunu görür. */
export function izBitis(ipucu, iz, kazandi) {
  return ipucu === 'yok' && !kazandi && !iz.birakti ? 'goster' : ipucu
}
