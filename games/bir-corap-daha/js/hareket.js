// Merkezi hareket sistemi. Canvas ve JS tarafındaki her görsel geçiş buradan geçer.
// Süre ve eğri yalnız css/tokenlar.css içinden gelir. Bu dosyada süre ya da eğri değeri yoktur.
// Modül saftır. Tokenları dışarıdan verilen okuyucudan alır, DOM'u ve saati bilmez.

// Geçiş adı ve süresini veren token. Yeni geçiş yalnız buraya eklenir.
export const GECIS_TOKENLARI = Object.freeze({
  kapanis: 'sure-kapanis',
  geri: 'sure-geri',
  zorlanma: 'sure-zorlanma',
  kabuk: 'sure-kabuk',
  esneme: 'sure-esneme',
  vurgu: 'sure-vurgu'
});

// Dönen hareket adı ve bir dönemin süresini veren token.
export const DONGU_TOKENLARI = Object.freeze({
  sarsinti: 'sure-sarsinti'
});

export const EGRI_TOKENI = 'egri-varsayilan';
export const AZALTILMIS_TOKENI = 'sure-azaltilmis';

export function hareketOlustur() {
  const sure = {};
  const donem = {};
  let azaltilmis = 0;
  // Tokenlar okunmadan önce hareket atlanır. Yasak doğrusal harekete düşülmez.
  let egri = () => 1;

  // okuyucu: { sure(ad), egri(ad) }. Tarayıcıda tokenOku() verir.
  function yenile(okuyucu) {
    for (const [ad, token] of Object.entries(GECIS_TOKENLARI)) sure[ad] = okuyucu.sure(token);
    for (const [ad, token] of Object.entries(DONGU_TOKENLARI)) donem[ad] = okuyucu.sure(token);
    azaltilmis = okuyucu.sure(AZALTILMIS_TOKENI);
    egri = okuyucu.egri(EGRI_TOKENI);
  }

  // Geçiş düz veridir. Süre başlangıçta tokendan alınır.
  function baslat(ad, simdi, azHareket = false) {
    if (!(ad in GECIS_TOKENLARI)) throw new Error(`GECIS_TOKENLARI: ${ad}`);
    return { ad, t0: simdi, sure: azHareket ? azaltilmis : sure[ad] };
  }

  // Geçen sürenin toplam süreye oranı. Eğri uygulanmamış ham değerdir.
  const oran = (gecis, simdi) => (gecis.sure > 0 ? Math.min(1, Math.max(0, (simdi - gecis.t0) / gecis.sure)) : 1);
  const bitti = (gecis, simdi) => oran(gecis, simdi) >= 1;
  // Görsel ilerleme her zaman varsayılan eğriden geçer.
  const ilerleme = (gecis, simdi) => egri(oran(gecis, simdi));
  const arasi = (gecis, simdi, bas, hedef) => bas + (hedef - bas) * ilerleme(gecis, simdi);
  // Dönen hareketin dönem içindeki yeri, 0 ile 1 arası.
  const faz = (ad, simdi) => (donem[ad] > 0 ? (simdi % donem[ad]) / donem[ad] : 0);

  const suresi = (gecis) => gecis.sure;

  return { yenile, baslat, suresi, oran, bitti, ilerleme, arasi, faz };
}
