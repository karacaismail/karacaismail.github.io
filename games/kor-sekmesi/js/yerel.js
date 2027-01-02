import { S } from '../kural/fizik.mjs'
// Sayaçlar ve bildirimler aynı kısa terimleri paylaşır.
export function yerellestir(dil) {
  const x = new Proxy({}, {get: (_, ad) => dil.t(`kor.${ad}`)})
  const puan = n => x.puan + ' ' + n
  const duvar = n => x.duvar + ' ' + n
  const oran = (n, toplam) => n + ' / ' + toplam
  const sonuc = (oz, p) => x.oz + ' ' + oz + ' · ' + puan(p)
  const sekme = (n, hak) => x.sekme + ' ' + oran(n, hak)
  const gunluk = (p, tamam, rahat) => [puan(p), tamam && '✓', rahat && x.rahat].filter(Boolean).join(' · ')
  const hedef = n => x.hedef + ' ' + n
  const isaret = n => x.isaret + ' ' + n
  const neden = {kabuk:x.kabuk, tavan:x.tavan, yansima:x.yansima, ocak:x.cubuk}
  const son = (n, top, h) => [isaret(n), x.top + ' ' + top, hedef(h)].join(' · ')
  const aci = a => Math.abs(a) + '° ' + (a < 0 ? x.sol : a > 0 ? x.sag : '↑')
  const guc = ad => x.sonra + ' · ' + ad
  const durdu = dil.t('kabuk.duraklatildi')
  const kayit = dil.t('kabuk.gizlilik.kayit')
  const el = x.del + ' ' + x.korAt
  const tus = '← → · ' + x.klavye
  const kor = x.kor + ' · ' + x.korAt
  const top = n => x.top + ' ' + n
  const ekstra = '+1 ' + x.top
  const tamam = x.duvar + ' 5 / 5 ✓'
  const basari = x.duvar + ' ✓'
  const bos = x.oz + ' 0'
  const oyun = x.oyna + ' ' + x.yakala
  const gecmis = (p, n, toplam, bitti, rahat) => gunluk(p, bitti, rahat) + ' · ' + isaret(oran(n, toplam))
  return {
    gucAdi:['', x.ikiz, x.genis, x.agir, x.ek],
    gucEtki:['',x.kor + ' ×2', x.cubuk + ' + ' + x.kor + ' ↔', x.kor + ' → ' + x.kabuk + ' →',x.tavan + ' +1'],
    eylem:{firlat:x.firlat, ucuyor:x.ucus, korAt:x.korAt, bitti:x.bitti},
    ipucu:{
      firlatIsaretci:x.oyna, firlatFare:x.oyna, firlatKlavye:tus, ucus:x.yakala, tav:x.isit, sonFirlat:x.del,
      nisanIlkIsaretci:el, nisanIlkFare:el, nisanIlkKlavye:tus, nisanIsaretci:kor, nisanFare:x.oyna, nisanKlavye:tus,
      nisanGuc:x.gucKural, ekonomi:basari + ' → ' + ekstra, hedef:x.hedefKural, gucDuvar:x.gucKural
    },
    bant:{
      duvar, gunlukDuvar:(n,m)=>x.gunluk + ' ' + oran(n,m), duvarBitti:basari + ' ' + ekstra, duvarBittiGunluk:basari,
      isaret, tekAtis:p=>x.atis + ' ×1 · +' + p, usta:basari, guc, sogukGuc:x.guc + ' ×', ekTop:ekstra, aciYok:x.oyna
    },
    karne:{sonuc,bos,enIyi:n=>x.iyiAtis + ' · ' + x.oz + ' ' + n},
    rozet:{buTop:ad=>x.top + ' · ' + ad, siradaki:guc},
    duyuru:{
      duvar:(n,oz,h)=>[duvar(n),x.oz + ' ' + oz,hedef(h)].join('. '), sekme, nisan:el,
      yapisti:(n,h)=>sekme(n,h) + '. ' + x.oyna, sonFirlat:(n,h)=>sekme(n,h) + '. ' + x.del, tav:x.zincirKural,
      aci:(a,o,g)=>aci(a) + '. ' + x.oz + ' ' + o + (g ? '. ' + x.guc + (g === 'alir' ? ' ✓' : ' ×') : ''),
      aciGizli:aci, aciYok:x.oyna + ' ' + tus, atis:(o,p,r,b)=>sonuc(o,p) + '. ' + (neden[r] || '') + (b>o ? '. ' + x.iyiAtis + ' ' + b : ''),
      kacti:n=>x.kayip + '. ' + top(n), topBitti:top, duvarBitti:(d,n,t,h)=>duvar(d) + ' ✓ ' + son(n,t,h),
      guc:(ad,etki)=>guc(ad) + ' · ' + etki, sogukGuc:x.guc + ' ×', ekTop:ekstra,
      bitti:p=>x.bitti + '. ' + puan(p), tamam:p=>tamam + '. ' + puan(p), durdu, surdu:x.surdur, yeni:x.yeni,
      rahatSonra:x.bekle, kayitYok:x.kayitYok,kayitYeni:x.kayitYok,kayitYedek:x.yedek
    },
    menu:{
      baslikDur:durdu, baslikDevam:durdu, acik:x.acik, kapali:x.kapali, kosu:x.kosu, gunluk:x.gunluk, rahatEk:x.rahat,
      turDurum:(tur,r)=>tur + (r ? ' · ' + x.rahat : ''), gunlukAciklama:t=>t + ' · ' + duvar(S.GUNLUK_DUVAR) + ' · ' + top(S.GUNLUK_TOP),
      rahatAciklama:x.rahatKural, rahatBekliyor:x.bekle, rekorYok:'∅', rekorPuan:(p,n)=>puan(p) + ' · ' + duvar(n), rekorGunluk:gunluk,
      satir:{kosu:x.kosu,kosuRahat:x.kosu + ' · ' + x.rahat,gunluk:x.gunluk,gunlukRahat:x.gunluk + ' · ' + x.rahat,zincir:x.zincir,
        isaret:x.kosu + ' · ' + x.isaret,isaretGunluk:x.gunluk + ' · ' + x.isaret,atisPuan:x.iyiAtis},
      zincir:String,isaret,isaretGunluk:oran,atisPuan:puan,gecmisSatir:gecmis,gecmisEski:gunluk,kayitNot:kayit,kayitYeni:x.kayitYok,kayitYedek:x.yedek
    },
    sonuc:{
      kosuBitti:x.kosu + ' · ' + x.bitti,gunlukBitti:x.bitti,tamam,yeniRekor:x.yeniRekor,
      satir:{duvar:x.duvar,isaret:x.isaret,zincir:x.zincir,atisPuan:x.iyiAtis,atis:x.atis,rekor:x.rekor},
      duvarGunluk:oran,isaretToplam:oran,yeniEnIyi:m=>m + ' · ' + x.yeniRekor,duvarBaslik:x.duvar,duvarSatir:duvar,duvarIsaret:son,
      oneriHedef:(n,h)=>duvar(n) + ' · ' + hedef(h),oneriTav:x.zincirKural,oneriIlk:x.del,oneriTam:x.isaret + ' ✓✓✓',gunlugeGec:x.gunluk,kosuyaGec:x.yeni
    },
    tuval:{puan:p=>'+' + p,soguk:x.soguk,tav:x.sicak,bos:'0',hedef,neden},
    sayfa:{
      slogan:x.del,sayacPuan:x.puan,sayacDuvar:x.duvar,sayacTop:x.top,duraklat:x.duraklat + ' · ' + x.ayar,
      oyunAlani:'Kor Sekmesi',oyunDugmeleri:x.oyna,sola:x.sol,saga:x.sag,yardim:tus + ' Escape · ' + x.duraklat,
      surdur:x.surdur,turBaslik:x.mod,yeniKosu:x.yeni,gunlukOyna:x.gunluk,onayMetin:x.bitir,onayEvet:x.onay,onayHayir:x.vazgec,
      ayarBaslik:x.ayar,ayarSes:x.ses,ayarTitresim:x.titresim,ayarHareket:x.az,ayarRahat:x.rahat,rekorBaslik:x.rekor,
      gecmisBaslik:x.gunluk + ' · ' + x.rekor,nasilBaslik:x.nasil,adim1:oyun,adim2:tus,adim3:x.isit,adim4:x.del,
      adim5:x.zincirKural,adim6:basari + ' → ' + ekstra,adim7:x.hedefKural,adim8:x.gucKural,sonucBirim:x.puan,tekrar:x.tekrar
    }
  }
}
