import type { Ayarlar, Karakter, Karar, SecenekAdi } from "../veri";

/**
 * aksam:  saat 23.58, sokakta serbest yürüyüş
 * durus:  saat durdu, tren geliyor (ara sahne)
 * cagri:  tren balkonda, eve gidiliyor
 * ev:     donmuş sofra, karar bekleniyor
 * balkon: karar verildi, trene biniliyor
 * bitti:  tren kalktı
 */
export type Adim = "aksam" | "durus" | "cagri" | "ev" | "balkon" | "bitti";

export type Durum = {
  adim: Adim;
  kahraman: string;
  isi: number;
  /** Son ısı harcamasından beri yürünen metre. */
  yol: number;
  mangalKullanildi: boolean;
  kararlar: Record<string, SecenekAdi>;
  izler: string[];
};

export type Eylem =
  | { tur: "yuru"; metre: number }
  | { tur: "isin" }
  | { tur: "saatDurdu" }
  | { tur: "trenYanasti" }
  | { tur: "eveGir" }
  | { tur: "kararVer"; karar: string; secenek: SecenekAdi }
  | { tur: "treneBin" };

export type Kurallar = {
  ayarlar: Ayarlar;
  karakterler: Record<string, Karakter>;
  kararlar: Record<string, Karar>;
};

export function yeniDurum({ ayarlar, karakterler }: Kurallar): Durum {
  if (!karakterler[ayarlar.kahraman]?.oynanabilir) {
    throw new Error(`ayarlar.json: "${ayarlar.kahraman}" oynanabilir bir karakter değil`);
  }
  return {
    adim: "aksam",
    kahraman: ayarlar.kahraman,
    isi: ayarlar.isi.baslangic,
    yol: 0,
    mangalKullanildi: false,
    kararlar: {},
    izler: [],
  };
}

/** Eylemi uygular. O an geçersiz olan eylem durumu değiştirmez, aynı nesne geri döner. */
export function uygula(durum: Durum, eylem: Eylem, k: Kurallar): Durum {
  const isit = (miktar: number): number =>
    Math.min(k.ayarlar.isi.enCok, Math.max(0, durum.isi + miktar));

  switch (eylem.tur) {
    case "yuru": {
      if (durum.adim === "durus" || durum.adim === "bitti" || !(eylem.metre > 0)) return durum;
      const toplam = durum.yol + eylem.metre;
      const harcanan = Math.floor(toplam / k.ayarlar.isi.kacMetredeBir);
      return { ...durum, yol: toplam - harcanan * k.ayarlar.isi.kacMetredeBir, isi: isit(-harcanan) };
    }
    case "isin":
      if (durum.mangalKullanildi || (durum.adim !== "aksam" && durum.adim !== "cagri")) return durum;
      return { ...durum, mangalKullanildi: true, isi: isit(k.ayarlar.isi.mangal) };
    case "saatDurdu":
      return durum.adim === "aksam" ? { ...durum, adim: "durus" } : durum;
    case "trenYanasti":
      return durum.adim === "durus" ? { ...durum, adim: "cagri" } : durum;
    case "eveGir":
      return durum.adim === "cagri" ? { ...durum, adim: "ev" } : durum;
    case "kararVer": {
      const secenek = k.kararlar[eylem.karar]?.secenekler[eylem.secenek];
      if (durum.adim !== "ev" || !secenek || durum.kararlar[eylem.karar]) return durum;
      return {
        ...durum,
        adim: "balkon",
        isi: isit(secenek.etki.isi),
        kararlar: { ...durum.kararlar, [eylem.karar]: eylem.secenek },
        izler: [...durum.izler, secenek.etki.iz],
      };
    }
    case "treneBin":
      return durum.adim === "balkon" ? { ...durum, adim: "bitti" } : durum;
  }
}

export const hizCarpani = (durum: Durum, { ayarlar }: Kurallar): number =>
  durum.isi > 0 ? 1 : ayarlar.isi.usumeHizCarpani;
