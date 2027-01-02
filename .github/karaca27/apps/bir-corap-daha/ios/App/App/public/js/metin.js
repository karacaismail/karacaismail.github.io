// Ekrandaki ve ekran okuyucudaki bütün metinler buradadır. Başka dosyada ekran metni yazılmaz.
// Çeviri için yalnız bu dosya çoğaltılır. Değişkenler işlev parametresidir, adları korunur.
// Eşya adları anahtarla eşlenir. Kural modülündeki adlar içerik kimliğidir, ekranda buradaki adlar kullanılır.

const ESYA = {
  corap: 'Çorap',
  kazak: 'Kazak',
  havlu: 'Havlu',
  ordek: 'Plastik ördek',
  ayakkabi: 'Ayakkabı',
  sampuan: 'Şampuan',
  gozluk: 'Gözlük',
  kupa: 'Kupa',
  kitap: 'Kitap',
  utu: 'Ütü'
};

// index.html içindeki sabit metinler. Anahtar, öğedeki data-m ya da data-m-etiket değeridir.
const DUZ = {
  baslik: 'Bir Çorap Daha',
  sahneEtiket: 'Bavul. Ok tuşları nişan alır. Boşluk eşyayı bırakır. Bu alan odaktayken F fermuarı çeker, R yeni tur açar.',
  gerilimEtiket: 'Gerilim',
  menu: 'Menü',
  menuBaslik: 'Ayarlar ve yardım',
  yeniTur: 'Yeni tur',
  birTaneDaha: 'Bir tane daha',
  fermuariCek: 'Fermuarı çek',
  geriAl: 'Geri al',
  ayniEsyalar: 'Aynı eşyalarla yeniden',
  siradakiBavul: 'Sıradaki bavul',
  nasilOynanir: 'Nasıl oynanır',
  kapat: 'Kapat',
  menuyuKapat: 'Menüyü kapat'
};

const IPUCU = {
  basla: 'Eşyayı bavulun üstünde gezdirin ve bırakın.',
  karar: 'Bir tane daha koyun ya da fermuarı çekin.',
  fermuar: 'Fermuar kolunu sağa sürükleyerek de kapatabilirsiniz.',
  yumusak: 'Kesik kenarlı eşya yumuşaktır. Yük altında ezilir.',
  kirilgan: 'Baklava işaretli eşya kırılgandır. Üstüne ağır eşya koymayın.',
  cizgi: 'Bavuldaki kesik çizgiyi aşan eşya gerilimi artırır.',
  esik: 'Bavul gerildi. Kırılgan eşyalar artık çatlar.'
};

export const M = {
  esya: (tur) => ESYA[tur] || tur,
  duz: DUZ,
  ipucu: IPUCU,
  // Menüdeki "Nasıl oynanır" listesi. İpuçlarının hepsi ve ölçerin anlamı.
  nasilListe: [
    IPUCU.basla,
    IPUCU.karar,
    IPUCU.fermuar,
    IPUCU.yumusak,
    IPUCU.kirilgan,
    IPUCU.cizgi,
    'Ölçerdeki kısa çentik çatlama eşiğidir. Kalın çentik patlama sınırıdır.',
    'Ölçerdeki kesik kutu sıradaki eşyanın ekleyeceği gerilimi gösterir.',
    'Ok, bu konumda bırakınca oluşacak gerilimi gösterir.',
    'Üstteki puan, fermuarı şimdi çekerseniz alacağınız puandır.'
  ],
  nasilAcildi: 'İpuçları oyun sırasında yeniden gösterilecek.',

  puan: (n) => `Puan ${n}`,
  puanArtis: (n) => `+${n}`,
  catlakDusus: (n) => `Çatlak −${n}`,
  sesDugmesi: (acik) => (acik ? 'Ses: Açık' : 'Ses: Kapalı'),
  titresimDugmesi: (acik) => (acik ? 'Titreşim: Açık' : 'Titreşim: Kapalı'),
  titresimYok: 'Bu tarayıcıda çalışmaz',

  gerilimSozu: (durumAdi) => ({ rahat: 'Rahat', gergin: 'Gergin', tasiyor: 'Taşıyor' })[durumAdi],
  olcerYazi: (yuzde, soz) => `Gerilim %${yuzde} · ${soz}`,
  olcerSes: (yuzde, soz) => `Yüzde ${yuzde}. ${soz}.`,
  olcerAralik: (enAz, enCok) => (enAz === enCok ? `Sıradaki eşya yüzde ${enAz} ekler.` : `Sıradaki eşya yüzde ${enAz} ile ${enCok} arası ekler.`),
  siradaki: 'Sıradaki',
  esyaPuani: (n) => `+${n}`,

  esyaBitti: 'Eşya bitti',
  yerKalmadi: 'Yer kalmadı',
  oncekiTur: (n) => `Önceki tur: ${n} eşya`,

  // Tur başındaki satır: bu sıranın en iyi sonucu ve sıradaki hedef.
  hedefIlk: 'Hedef 1/3: bavulu kapatın.',
  enIyi: (n) => `En iyi: ${n} puan.`,
  hedefOrta: (n) => `Hedef 2/3: ${n} puan.`,
  hedefUst: (n) => `Hedef 3/3: ${n} puan, çatlaksız.`,
  hedefTamam: 'Üç hedef tamam.',

  duyuruEsyaBitti: 'Eşya bitti. Fermuarı çekin.',
  duyuruYerKalmadi: 'Yer kalmadı. Fermuarı çekin.',
  duyuruOnceEsya: 'Önce bir eşya koyun.',
  duyuruYerlesti: (ad, yuzde) => `${ad} yerleşti. Gerilim yüzde ${yuzde}.`,
  duyuruPuan: (n) => `Puan ${n}.`,
  duyuruCatlar: (n) => `Kırılgan eşya çatlar. Puan ${n}.`,
  duyuruSiradaki: (ad) => `Sıradaki: ${ad}.`,
  duyuruTasti: (ad) => `${ad} sığmadı. Bavul taşıyor. Fermuar zorlanıyor.`,
  duyuruPatladi: 'Bavul patladı.',
  duyuruElde: 'Eşya elinizde kaldı.',
  duyuruYeniTur: 'Yeni tur.',
  duyuruSiradakiBavul: 'Sıradaki bavul.',
  duyuruBastan: 'Tur baştan açıldı.',
  duyuruGeriYolu: (n) => `Geri al düğmesi ${n} eşyalı turu geri getirir.`,
  duyuruIlkEsya: (ad) => `İlk eşya: ${ad}.`,
  duyuruGeriGeldi: (n, yuzde) => `Önceki tur geri geldi. Bavulda ${n} eşya var. Gerilim yüzde ${yuzde}.`,
  duyuruGeriOlmadi: 'Önceki tur geri getirilemedi.',
  kayitAcilamadi: 'Eski turunuz açılamadı. Aynı eşyalarla baştan başladınız.',

  sonucKapandi: 'Bavul kapandı.',
  sonucPatladi: 'Bavul patladı.',
  sonucPuan: (n) => `${n} puan`,
  sonucTeselli: (n) => `Teselli puanı: ${n}`,
  neden: (ad, fazla) => `${ad} sığmadı. ${fazla <= 1 ? 'Bir eşya fazlaydı.' : `${fazla} eşya fazlaydı.`}`,
  catlak: (ad, tam, dusuk) => `${ad} çatladı. ${tam} yerine ${dusuk} puan.`,
  // En iyi durma noktası. Oyuncunun kendi hamlelerinden hesaplanır.
  durmaIyi: (esya, puan) => `Kendi hamlelerinizde en iyi an buydu: ${esya}. eşya, ${puan} puan.`,
  durmaGec: (esya, puan) => `Fermuarı ${esya}. eşyada çekseydiniz ${puan} puan alırdınız.`,
  sonucHedef: (kac) => ({ 1: 'Bu turda 1 hedef tamam.', 2: 'Bu turda 2 hedef tamam.', 3: 'Bu turda üç hedef de tamam.' })[kac] || '',
  sonucSiradakiOrta: (n) => `Sıradaki hedef: ${n} puan.`,
  sonucSiradakiUst: (n) => `Sıradaki hedef: ${n} puan, çatlaksız.`,
  enIyiYok: 'Henüz en iyi sonucunuz yok.',
  enIyiIlk: 'İlk sonucunuz kaydedildi.',
  enIyiYeni: (onceki) => `Yeni en iyi sonucunuz. Önceki: ${onceki} puan.`,
  enIyiSonuc: (n) => `En iyi sonucunuz: ${n} puan.`,
  duyuruSonucPuan: (n) => `${n} puan.`,
  duyuruTeselli: (n) => `Teselli puanı: ${n}.`
};

// Türkçe tam cümleleri ve eski kayıtların içeriğini koru.
const turkce = { ...M };
export function metinSec(dil) {
  const t = dil.t;
  const say = dil.sayi;
  const ok = (n) => ' → ' + say(n) + '%';
  if (dil.kod === 'tr') {
    Object.assign(M, turkce, { ok });
    return;
  }
  const oku = (anahtarlar) => Object.fromEntries(anahtarlar.map((ad) => [ad, t(ad)]));
  const duz = oku(['baslik','gerilimEtiket','menu','yeniTur','birTaneDaha','fermuariCek','geriAl','ayniEsyalar','siradakiBavul','nasilOynanir','kapat']);
  duz.menuBaslik = duz.menu;
  duz.menuyuKapat = duz.kapat;
  duz.sahneEtiket = '← → · Space ' + duz.birTaneDaha + ' · F ' + duz.fermuariCek + ' · R ' + duz.yeniTur;
  const ipucu = oku(Object.keys(IPUCU));
  const ayar = (ad) => (acik) => t(ad) + ' · ' + t(acik ? 'acik' : 'kapali');
  const etiket = (ad) => (n) => t(ad) + ' ' + say(n);
  const puan = etiket('puan');
  const rekor = etiket('enIyi');
  const once = etiket('onceki');
  const artis = (n) => '+' + say(n);
  const olcer = (n, soz) => duz.gerilimEtiket + ' ' + say(n) + '% · ' + soz;
  const hedef = (k) => t('hedef') + ' ' + say(k) + '/3';
  const orta = (n) => hedef(2) + ' · ' + puan(n);
  const ust = (n) => hedef(3) + ' · ' + puan(n) + ' · ' + t('temiz');
  const durma = (i,n) => t('durma') + ' #' + say(i) + ' · ' + puan(n);
  const zip = duz.fermuariCek;
  const ekle = duz.birTaneDaha;
  const patla = t('patladi');
  Object.assign(M, {
    duz, ipucu, ok, puan, esya: t, nasilListe: [...Object.values(ipucu), t('tahmin')], nasilAcildi: duz.sahneEtiket,
    puanArtis: artis, catlakDusus: (n) => t('catlak') + ' −' + say(n),
    sesDugmesi: ayar('ses'), titresimDugmesi: ayar('titresim'), titresimYok: t('yok'),
    gerilimSozu: t, olcerYazi: olcer, olcerSes: olcer,
    olcerAralik: (a,b) => t('siradaki') + ' +' + say(a) + '% … +' + say(b) + '%',
    siradaki: t('siradaki'), esyaPuani: artis, esyaBitti: t('esyaBitti'), yerKalmadi: t('yerKalmadi'),
    oncekiTur: once, hedefIlk: hedef(1) + ' · ' + zip, enIyi: rekor, hedefOrta: orta, hedefUst: ust,
    hedefTamam: hedef(3) + ' ✓', duyuruEsyaBitti: t('esyaBitti') + '. ' + zip,
    duyuruYerKalmadi: t('yerKalmadi') + '. ' + zip, duyuruOnceEsya: ipucu.basla,
    duyuruYerlesti: (ad,n) => ad + '. ' + duz.gerilimEtiket + ' ' + say(n) + '%',
    duyuruPuan: puan, duyuruCatlar: (n) => ipucu.esik + ' ' + puan(n), duyuruSiradaki: (ad) => t('siradaki') + ' ' + ad,
    duyuruTasti: (ad) => ad + ' · ' + t('tasiyor'), duyuruPatladi: patla, duyuruElde: ipucu.basla,
    duyuruYeniTur: duz.yeniTur, duyuruSiradakiBavul: duz.siradakiBavul, duyuruBastan: duz.yeniTur,
    duyuruGeriYolu: (n) => duz.geriAl + ' · ' + once(n), duyuruIlkEsya: (ad) => ekle + ' · ' + ad,
    duyuruGeriGeldi: (n,y) => once(n) + ' · ' + duz.gerilimEtiket + ' ' + say(y) + '%',
    duyuruGeriOlmadi: t('hata'), kayitAcilamadi: t('hata') + '. ' + duz.yeniTur,
    sonucKapandi: t('kapandi'), sonucPatladi: patla, sonucPuan: puan, sonucTeselli: puan,
    neden: (ad,n) => ad + ' · ' + t('tasiyor') + ' +' + say(n),
    catlak: (ad,a,b) => ad + ' · ' + t('catlak') + ' ' + say(a) + ' → ' + say(b),
    durmaIyi: durma, durmaGec: durma, sonucHedef: (n) => hedef(n) + ' ✓', sonucSiradakiOrta: orta,
    sonucSiradakiUst: ust, enIyiYok: t('enIyi') + ' …', enIyiIlk: t('enIyi') + ' ✓',
    enIyiYeni: (n) => t('enIyi') + ' ✓ · ' + once(n), enIyiSonuc: rekor, duyuruSonucPuan: puan, duyuruTeselli: puan
  });
}

// Kayıtlı eski yerleşimlerde ara gerilim ölçülmediyse sayı uydurma.
export function bavulOzeti(d, K, otomatik, onceki) {
  const s = d.sonuc;
  const en = K.enIyiDurma(d);
  const yuzde = oran => `%${Math.round(100 * oran)}`;
  const steps = d.hamleler.map((x, i) => {
    const g = d.gecmis[i];
    const konum = yuzde(x / K.BAVUL.genislik);
    const gerilim = Number.isFinite(g?.oran) ? ` · Gerilim ${yuzde(g.oran)}` : '';
    const eski = onceki?.path?.[i];
    const yer = eski ? ` · Önceki turda soldan ${yuzde(eski[0])}` : '';
    return `${K.ESYALAR[d.sira[i]].ad} · Soldan ${konum}${yer}${gerilim}${g ? g.patlar ? ' · Taştı' : ` · Kapatırsanız ${g.puan} puan` : ''}`;
  });
  steps.push(otomatik ? 'Bavul taştı. Fermuar zorlanınca bavul patladı.' : s.patladi ? 'Fermuarı çektiniz, bavul patladı.' : 'Fermuarı kapattınız.');
  const tavan = d.govdeler.reduce((puan, g) => puan + K.ESYALAR[g.tur].puan, 0);
  return {
    score: s.puan, unit: 'puan', win: !s.patladi,
    skill: s.patladi ? 0 : Math.min(100, Math.round(s.verim * s.puan / tavan)), steps,
    path: d.govdeler.map((g, i) => [d.hamleler[i] / K.BAVUL.genislik, Math.max(0, Math.min(1, g.y / K.BAVUL.derinlik))]),
    metrics: { "Gerilim": yuzde(s.oran), "Verim": `%${s.verim}`, 'Eşya': s.esyaSayisi, 'Çatlak': s.catlaklar.length,
      'En iyi durak': en ? `${en.esya}. eşya · ${en.puan} puan` : 'Yok', 'Taşıran': s.tasiran || 'Yok' },
    tip: en && (s.patladi || en.puan > s.puan) ? `${en.esya}. eşyadan sonra kapatırsanız ${en.puan} puan alırsınız.`
      : s.catlaklar.length ? 'Kırılgan eşyaların üstüne ağır eşya koymayın.' : 'Sıradaki eşyayı bırakmadan önce gerilim tahminini kontrol edin.'
  };
}
