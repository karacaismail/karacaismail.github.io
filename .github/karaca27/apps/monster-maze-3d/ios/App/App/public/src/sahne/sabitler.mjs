// Üç boyutlu sahnenin merkezi değerleri. Bölüm renkleri icerik.mjs içindeki LEVELS verisinden gelir.
export const CELL = 2;
export const WALL_H = 1.6;

export const KAMERA = Object.freeze({
  ACI: 50,                 // dikey görüş açısı, derece
  ACI_DIKEY: 72,           // dikey ekranda en geniş açı
  EGIM: 0.36,              // geri uzaklık / yükseklik. Ön duvar karakteri kapatmasın diye 0,55'ten indirildi (ışın testi)
  UZAKLIK: 11.4,           // özgün kamera uzaklığı
  KARANLIK_CARPAN: 0.8,    // karanlık bölümde kamera yakındır
  YATAY_YARI: 5.4,         // iki yanda 2 hücre ve pay (birim)
  DIKEY_YARI: 4.1,         // önde ve arkada 2 hücre ve pay
  DIKEY_PAY: 0.85,
  DIKEY_KAYDIRMA: 0.06,    // dikey ekranda görüntü yukarı kayar, yön düğmeleri karakteri örtmez
  SABIT_ALAN: CELL,        // merkezden her yönde bir adım serbest
  YUMUSAMA: 18,            // takipte iki kademeli yumuşatma (1/sn)
  HIZ_SINIRI: 17,          // kamera en çok bu hızla kayar (birim/sn)
  MENU_DONUS: 0.0002,      // menü kamerası radyan/ms
});

export const HAREKET = Object.freeze({
  KARAKTER_YUMUSAMA: 14,   // karakter hücreye yaklaşma katsayısı (1/sn)
  DONUS_YUMUSAMA: 10,
  KORUMA_PARLAKLIK: 0.5,
});

export const RENK = Object.freeze({
  // Tehlike karosu ve işareti. İşaret ile karo arasında en az 3:1 kontrast vardır (test/token/kontrast.test.mjs).
  LAV_SICAK: 0xd63c0a,
  LAV_SICAK_ISARET: 0xfff1c2,
  LAV_UYARI: 0x8a2a10,
  LAV_UYARI_ISARET: 0xfff1c2,
  LAV_SONUK: 0x3a1d16,
  LAV_SONUK_ISARET: 0xb8735a,
  BUZ: 0x9ad4f5,
  BUZ_ISARET: 0x0b3a66,
  RUZGAR_ISARET: 0xffffff,
  BASLANGIC: 0x14b8a6,
  KAPI: 0xfdd35a,
  KAPI_ISIK: 0xfbbf24,
  KAPI_HALKA: 0xf5b942,
  TAS: 0x9ba3ff,
  TAS_ISIK: 0x7c85f2,
  PARCACIK: { hasar: 0xff4444, lav: 0xff4400, tas: 0x818cf8, altin: 0xfbbf24, iz: 0xa855f7 },
  MENU: { duvar: 0x3a2060, zemin: 0x1a1030, sis: 0x050510, isik: 0xa855f7 },
  HASAR_PARLAMA: 0xff2222,
});

// Kalite kademeleri. Kare süresi ölçümüyle yukarıdan aşağı düşer.
export const KADEME_SIRASI = Object.freeze(['yuksek', 'orta', 'dusuk']);
export const KADEME = Object.freeze({
  yuksek: { golge: true, golgeBoyutu: 1024, yumusakGolge: true, pikselOrani: 2, kenarYumusatma: true },
  orta: { golge: true, golgeBoyutu: 512, yumusakGolge: false, pikselOrani: 1.5, kenarYumusatma: false },
  dusuk: { golge: false, golgeBoyutu: 0, yumusakGolge: false, pikselOrani: 1, kenarYumusatma: false },
});
export const KALITE_OLCUMU = Object.freeze({
  PENCERE: 90,        // kare
  BEKLEME: 120,       // kademe değişince yok sayılan kare
  ESIK_MS: 28,        // ortanca kare süresi bunu aşarsa kademe düşer
  AZAMI_MS: 250,      // sekme geçişi gibi sıçramalar sayılmaz
});

export const HAVUZ = Object.freeze({ PARCACIK: 96, DUVAR: 475, TAS: 18, LAV: 20, BUZ: 15, RUZGAR: 25 });

// Menü arka planındaki gösteri labirenti. Bölüm değildir, oynanmaz.
export const GOSTERI = Object.freeze({ cols: 11, rows: 9, seed: 12345, sis: 0.02, ortamIsik: 0.7, yonIsik: 1.6, noktaIsik: 60 });
