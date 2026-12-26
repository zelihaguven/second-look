import { uygula, yeniDurum, type Durum, type Eylem, type Kurallar } from "./kurallar/durum";

/** Girdi ile oyun durumu arasındaki kapı. Uzaktan modda aynı arayüzü sunucu odası karşılayacak. */
export interface Oda {
  readonly durum: Durum;
  gonder(eylem: Eylem): void;
}

export function yerelOda(kurallar: Kurallar, degisti: (yeni: Durum, eski: Durum) => void): Oda {
  let durum = yeniDurum(kurallar);
  return {
    get durum() {
      return durum;
    },
    gonder(eylem) {
      const eski = durum;
      durum = uygula(eski, eylem, kurallar);
      if (durum !== eski) degisti(durum, eski);
    },
  };
}
