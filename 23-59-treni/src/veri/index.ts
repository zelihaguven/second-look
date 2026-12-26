import ayarlarJson from "./ayarlar.json";
import karakterlerJson from "./karakterler.json";
import kararlarJson from "./kararlar.json";
import metinler from "./metinler.json";

export type Gorunus = {
  govde: "koni" | "kare" | "uzun" | "kedi";
  /** Metre. */
  boy: number;
  /** Genişlik çarpanı, 1 normal. */
  en: number;
  ana: string;
  vurgu: string;
  ten: string;
  sacRengi: string;
  sac: "yok" | "kisa" | "kut" | "topuz" | "orgu";
  baslik: "yok" | "bere" | "kasket";
  esya: "yok" | "nar" | "anahtar" | "harita";
};

export type Beceri = { ad: string; isi: number; etki: string };

export type Karakter = {
  ad: string;
  yas?: number;
  rol: string;
  oynanabilir: boolean;
  huy: string;
  tutulmamisSoz?: string;
  can?: number;
  hiz?: number;
  beceriler?: Beceri[];
  gorunus: Gorunus;
  aile?: { rol: string; gorunus: Gorunus }[];
};

export type SecenekAdi = "A" | "B";

export type Secenek = {
  metin: string;
  ipucu: string;
  etki: { isi: number; iz: string };
  sonuc: string[];
  ozet: string;
};

export type Karar = {
  yer: string;
  soru: string;
  secenekler: Record<SecenekAdi, Secenek>;
};

export type Ayarlar = typeof ayarlarJson;

export const ayarlar: Ayarlar = ayarlarJson;
export const karakterler = karakterlerJson as Record<string, Karakter>;
export const kararlar = kararlarJson as Record<string, Karar>;
export { metinler };
