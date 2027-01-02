// Cihazdaki kaydın okunması ve göçü. Saftır: DOM'u ve localStorage'ı bilmez, metin alır ve düz veri verir.
// Depo anahtarı ve eski alan adları değişmez. Yalnız alan eklenir.

export const ANAHTAR = 'bir-corap-daha:v1';

// İlk oyunda sırayla gösterilen ipuçlarının adları.
export const IPUCU_ADLARI = Object.freeze(['basla', 'karar', 'fermuar', 'yumusak', 'kirilgan', 'cizgi', 'esik']);

const HEDEF_EN_COK = 3;

// En iyi sonuç eşya sırasına (tohuma) göre ayrı tutulur. Farklı sıralar birbiriyle karşılaştırılmaz.
// Eski kayıtta hedef alanı yoktur. Eski en iyi sonuç kapanmış bir bavuldur: ilk hedef kazanılmıştır.
function enIyilerOku(ham) {
  const temiz = {};
  if (!ham || typeof ham !== 'object') return temiz;
  for (const [tohum, k] of Object.entries(ham)) {
    if (!k || !Number.isFinite(k.puan)) continue;
    temiz[tohum] = {
      puan: k.puan,
      verim: Number.isFinite(k.verim) ? k.verim : 0,
      hedef: Number.isInteger(k.hedef) && k.hedef >= 0 && k.hedef <= HEDEF_EN_COK ? k.hedef : 1,
      kv: Number.isInteger(k.kv) ? k.kv : 1 // sonucun alındığı kural sürümü
    };
  }
  return temiz;
}

// Hesaplanmış hedef puanları. Yalnız önbellektir, silinirse yeniden hesaplanır.
function hedeflerOku(ham) {
  const temiz = {};
  if (!ham || typeof ham !== 'object') return temiz;
  for (const [tohum, h] of Object.entries(ham)) {
    if (h && Number.isInteger(h.kv) && Number.isFinite(h.orta) && Number.isFinite(h.ust)) {
      temiz[tohum] = { kv: h.kv, orta: h.orta, ust: h.ust, esya: Number.isFinite(h.esya) ? h.esya : 0, ulasilir: h.ust > 0 };
    }
  }
  return temiz;
}

function ipucuOku(ham, oynadi) {
  const gorulen = {};
  if (ham && typeof ham === 'object') {
    for (const ad of IPUCU_ADLARI) if (ham[ad] === true) gorulen[ad] = true;
    return gorulen;
  }
  // Alan yoksa kayıt eskidir. Oynamış kişiye ipucu gösterilmez.
  if (oynadi) for (const ad of IPUCU_ADLARI) gorulen[ad] = true;
  return gorulen;
}

// Depodaki metni güncel biçime çevirir. Bozuk ya da boş metin yeni oyuncu demektir.
export function depoCoz(metin) {
  let ham = null;
  try {
    ham = JSON.parse(metin || 'null');
  } catch {
    ham = null;
  }
  const d = ham && typeof ham === 'object' && !Array.isArray(ham) ? ham : {};
  const enIyiler = enIyilerOku(d.enIyiler);
  const turNo = Number.isInteger(d.turNo) && d.turNo > 0 ? d.turNo : 1;
  const oyun = d.oyun && typeof d.oyun === 'object' ? d.oyun : null;
  const geri = d.geri && typeof d.geri === 'object' ? d.geri : null; // tur ortasında silinen turun kaydı. Tek adım geri alınır.
  const oynadi = Object.keys(enIyiler).length > 0 || turNo > 1 || Boolean(geri) || Boolean(oyun && Array.isArray(oyun.hamleler) && oyun.hamleler.length > 0);
  const ses = d.ses !== false;
  return {
    ses,
    // Eski kayıtta ses düğmesi titreşimi de kapatıyordu. Değer ikisine de taşınır.
    titresim: typeof d.titresim === 'boolean' ? d.titresim : ses,
    enIyiler,
    turNo,
    oyun,
    onceki: Number.isFinite(d.onceki) ? d.onceki : null,
    geri,
    ipucu: ipucuOku(d.ipucu, oynadi),
    hedefler: hedeflerOku(d.hedefler)
  };
}

// En iyi sonucu yazar. Kazanılan hedef sayısı geri gitmez. En eski kayıtlar sınırı aşınca silinir.
export function enIyiYaz(depo, tohum, sonuc, hedef, kv, sinir) {
  const eski = depo.enIyiler[tohum] || null;
  const daha = !eski || sonuc.puan > eski.puan;
  const kayit = daha ? { puan: sonuc.puan, verim: sonuc.verim, hedef: 0, kv } : { ...eski };
  kayit.hedef = Math.max(eski ? eski.hedef : 0, hedef);
  delete depo.enIyiler[tohum];
  depo.enIyiler[tohum] = kayit;
  const adlar = Object.keys(depo.enIyiler);
  while (adlar.length > sinir) delete depo.enIyiler[adlar.shift()];
  return daha;
}

export function hedefYaz(depo, tohum, hedef, sinir) {
  delete depo.hedefler[tohum];
  depo.hedefler[tohum] = { kv: hedef.kv, orta: hedef.orta, ust: hedef.ust, esya: hedef.esya, ulasilir: hedef.ulasilir };
  const adlar = Object.keys(depo.hedefler);
  while (adlar.length > sinir) delete depo.hedefler[adlar.shift()];
}
