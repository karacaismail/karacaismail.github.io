// Kenardan: ekran metinleri. Yalın Türkçe, "siz" hitabı. Noktalı virgül ve uzun çizgi kullanılmaz.
// Bu modül DOM kullanmaz. Testler metinleri buradan okur.

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi']
const KENAR = { '>': 'Soldan', '<': 'Sağdan', v: 'Üstten', '^': 'Alttan' }
const YONE = { '>': 'sağa', '<': 'sola', v: 'aşağı', '^': 'yukarı' }
const RENKLER = ['', 'kiremit', 'zeytin', 'deniz camı', 'hardal', 'erik', 'ortak']

const coz = (hamle) => {
  const m = /^([SK])(\d+)([<>v^])$/.exec(String(hamle))
  return m ? { satir: m[1] === 'S', sira: m[2], yon: m[3] } : { satir: true, sira: '1', yon: '>' }
}
// "Soldan 3. satır", "Üstten 2. sütun"
const sira = (hamle) => {
  const h = coz(hamle)
  return `${KENAR[h.yon]} ${h.sira}. ${h.satir ? 'satır' : 'sütun'}`
}
// "3. satırı sağa", "2. sütunu aşağı"
const siraYone = (hamle) => {
  const h = coz(hamle)
  return `${h.sira}. ${h.satir ? 'satırı' : 'sütunu'} ${YONE[h.yon]}`
}
const yone = (hamle) => YONE[coz(hamle).yon]
const renk = (no) => RENKLER[no] || 'ortak'

/** "YYYY-AA-GG" metnini "1 Ocak 2027 Cuma günü" biçiminde yazar. */
export function tarihYaz(tarih) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tarih))
  if (!m) return ''
  const g = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return `${g.getDate()} ${AYLAR[g.getMonth()]} ${g.getFullYear()} ${GUNLER[g.getDay()]} günü`
}

export const M = {
  bolum: (no) => `Bölüm ${no}`,
  gunluk: 'Günün tepsisi',
  ozel: 'Deneme tepsisi',
  perde: (no, ad) => `Perde ${no}: ${ad}`,
  tahtaAdi: (w, h) => `Oyun tahtası. ${h} satır, ${w} sütun.`,

  baslangic: (izin) => (izin > 0 ? `Tepsiyi boşaltın. En çok ${izin} taş kalabilir.` : 'Tepsiyi boşaltın.'),
  // İlk üç bölüm terimleri ilk görüldükleri yerde açıklar: fiske, boş fiske, usta.
  ogretici: {
    1: () => 'Bir sırayı kaydırın. Her kaydırma 1 fiske harcar.',
    2: () => 'Tek taş gitmez. Kaydırın, taşlar yan yana gelsin.',
    3: (izin) => `En çok ${izin} taş kalabilir. Usta, bilinen en az fiske sayısıdır.`,
  },
  kaydirin: 'Parmağınızı bir sıra boyunca kaydırın.',
  donus: 'Son turunuzun sonucu duruyor.',
  yeniOrtak: 'Yeni: ortak taş. Beş taşlı grup gidince kalır. Her renge uyar.',
  yeniKazik: 'Yeni: kazık. Kaymaz ve gitmez. Fiskeyi durdurur.',
  hazirlaniyor: 'Günün tepsisi hazırlanıyor.',
  gunlukHata: 'Günün tepsisi açılamadı. Bölümlerden devam edebilirsiniz.',

  // Kısa metin ekranda görünür. Tam metin ekran okuyucuya gider: sıra, sonuç ve kalan sayılar.
  gittiKisa: (n, renkNo) => `${n} ${renk(renkNo)} taş gitti.`,
  gittiOrtakKisa: (n, renkNo) => `${n} ${renk(renkNo)} taş gitti. Yerinde ortak taş kaldı.`,
  bosKisa: (hamle) => `Taş gitmedi. Tahta ${yone(hamle)} kaydı. 1 fiske harcandı.`,
  hamleTam: (hamle, kisa, kalan, fiske) => `${sira(hamle)}. ${kisa} ${kalan} taş, ${fiske} fiske kaldı.`,
  ret: 'Bu hamle tahtayı değiştirmiyor. Fiske harcanmadı.',
  onizleGider: (hamle, n, renkNo) => `${n} ${renk(renkNo)} taş gidecek. Tahta ${yone(hamle)} kayacak.`,
  onizleBos: (hamle) => `Taş gitmeyecek. Tahta ${yone(hamle)} kayacak. 1 fiske harcanır.`,
  onizleRet: 'Bu hamle tahtayı değiştirmiyor.',
  onizleTam: (hamle, kisa) => `${sira(hamle)}. ${kisa}`,
  yonAdi: { '>': 'Sağa kaydırın', '<': 'Sola kaydırın', v: 'Aşağı kaydırın', '^': 'Yukarı kaydırın' },
  yonYolla: { '>': 'Sağa yollayın', '<': 'Sola yollayın', v: 'Aşağı yollayın', '^': 'Yukarı yollayın' },
  yonKapali: { '>': 'Sağa kaydırmak tahtayı değiştirmiyor', '<': 'Sola kaydırmak tahtayı değiştirmiyor', v: 'Aşağı kaydırmak tahtayı değiştirmiyor', '^': 'Yukarı kaydırmak tahtayı değiştirmiyor' },
  yonSecin: (x, y) => `${y}. satır, ${x}. sütun seçili. Bir yön seçin.`,
  vazgecildi: 'Seçim kapatıldı.',
  imlec: (x, y, icerik) => `${y}. satır, ${x}. sütun. ${icerik}.`,
  hucre: { bos: 'Boş', ortak: 'Ortak taş', kazik: 'Kazık', tas: (renkNo) => `${renk(renkNo)} taş` },
  oneri: (hamle) => `Öneri: ${siraYone(hamle)} kaydırın.`,
  oneriYok: 'Bu tahtada önerecek hamle kalmadı. Geri alabilir ya da baştan alabilirsiniz.',
  geriAlindi: (kalan) => (kalan >= 0 ? `Son hamle geri alındı. ${kalan} geri alma hakkınız kaldı.` : 'Son hamle geri alındı.'),
  geriAlYok: 'Geri alma hakkınız bitti. Baştan alabilirsiniz.',
  bastan: 'Tahta baştan açıldı.',
  bastanGeriVar: 'Tahta baştan açıldı. İsterseniz geri alabilirsiniz.',
  bastanGeriAlindi: 'Baştan alma geri alındı. Kaldığınız yerdesiniz.',

  dugme: {
    geriAl: (kalan) => (kalan >= 0 ? `Geri alın (${kalan})` : 'Geri alın'),
    bastanGeri: 'Baştan almayı geri alın',
    tahtayaBak: 'Tahtaya bakın',
    sonucuGoster: 'Sonucu gösterin',
    sonraki: 'Sonraki bölüm',
    yenidenDene: 'Yeniden deneyin',
    bolumlereDon: 'Bölümlere dönün',
    tekrar: 'Yeniden oynayın',
    daha: 'Daha az fiskeyle deneyin',
  },

  sonuc: {
    usta: 'Usta işi',
    temiz: 'Tepsi boş',
    gecti: 'Geçtiniz',
    olmadi: 'Olmadı',
    ustaAciklama: (fiske) => `Tepsiyi ${fiske} fiskede boşalttınız. Bilinen en az sayı bu.`,
    temizAciklama: (fiske, usta) => `Tepsiyi ${fiske} fiskede boşalttınız. Usta sayısı ${usta}.`,
    gectiAciklama: (kalan) => `${kalan} taş kaldı. Tepsiyi boşaltırsanız ikinci çentiği alırsınız.`,
    olmadiAciklama: (kalan, izin) => (izin > 0 ? `${kalan} taş kaldı. En çok ${izin} taş kalabilir.` : `${kalan} taş kaldı. Tepsi boşalmalı.`),
    centik: (n) => `3 çentikten ${n}`,
    puan: (p) => `Puan ${p}`,
    rekor: (p) => `Rekorunuz ${p}`,
    yeniRekor: 'Yeni rekor',
    sonBolum: 'Bütün bölümleri açtınız. Günün tepsisi her gün yenilenir.',
  },

  bolumler: {
    ad: (no, centik) => (centik > 0 ? `Bölüm ${no}, ${centik} çentik` : `Bölüm ${no}, henüz geçilmedi`),
    kilitli: (no) => `Bölüm ${no}, kilitli`,
    kilitNotu: (no, onceki) => `Bölüm ${no} kilitli. Önce Bölüm ${onceki} geçilmeli.`,
    gunluk: (tarih) => `Günün tepsisi, ${tarih}`,
    gunlukSonuc: (centik, puan) => (centik > 0 ? `Bugün ${centik} çentik aldınız. Puanınız ${puan}.` : `Bugün denediniz. Puanınız ${puan}.`),
    gunlukYeni: 'Bugün henüz oynamadınız.',
    toplam: (centik, enCok) => `${enCok} çentikten ${centik} sizde.`,
  },

  titresimYok: 'Bu cihaz titreşimi desteklemiyor.',
  titresimVar: 'Taşlar gidince telefon kısa titrer.',
}
