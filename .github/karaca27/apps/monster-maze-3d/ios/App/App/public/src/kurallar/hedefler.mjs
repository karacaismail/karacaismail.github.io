// Bölüm sonucu: üç ayrı hedef ve tam sayı puan.
// Hedefler: kapıya varın, bütün taşları toplayın, süre hedefinin altında bitirin.
// Her hedef ayrı yıldızdır ve ayrı koşuda kazanılabilir.

export const HEDEF_SIRASI = Object.freeze(['kapi', 'tas', 'sure']);
export const PUAN = Object.freeze({ TAS: 100, CAN: 200, SANIYE: 10 });

export const sureHedefiSn = (level) => level.starTimes[1];

export function sonucHesapla(d, level) {
  const sureMs = d.sureMs;
  const sureSn = sureMs / 1000;
  const primSn = Math.max(0, Math.floor(level.starTimes[0] - sureSn));
  const puan = d.tas * PUAN.TAS + Math.max(0, d.can) * PUAN.CAN + primSn * PUAN.SANIYE;
  return {
    sureMs,
    tas: d.tas, toplamTas: d.toplamTas,
    can: d.can, azamiCan: d.azamiCan,
    puan,
    hedefler: {
      kapi: d.kazandi === true,
      tas: d.kazandi === true && d.tas >= d.toplamTas,
      sure: d.kazandi === true && sureMs <= sureHedefiSn(level) * 1000,
    },
  };
}

export const hedefSayisi = (h) => HEDEF_SIRASI.reduce((n, k) => n + (h && h[k] ? 1 : 0), 0);
