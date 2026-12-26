import { describe, expect, it } from "vitest";
import { ayarlar, kararlar, karakterler } from "../veri";
import { hizCarpani, uygula, yeniDurum, type Durum, type Eylem, type Kurallar } from "./durum";

const k: Kurallar = { ayarlar, karakterler, kararlar };
const oyna = (eylemler: Eylem[], d: Durum = yeniDurum(k)): Durum =>
  eylemler.reduce((durum, e) => uygula(durum, e, k), d);

const sofrayaKadar: Eylem[] = [{ tur: "saatDurdu" }, { tur: "trenYanasti" }, { tur: "eveGir" }];

describe("ısı", () => {
  it("ayarlardaki ısıyla başlar", () => {
    expect(yeniDurum(k).isi).toBe(20);
  });

  it("yürüdükçe harcar, artan metreyi unutmaz", () => {
    const m = ayarlar.isi.kacMetredeBir;
    expect(oyna([{ tur: "yuru", metre: m - 1 }]).isi).toBe(20);
    expect(oyna([{ tur: "yuru", metre: m - 1 }, { tur: "yuru", metre: 1 }]).isi).toBe(19);
    expect(oyna([{ tur: "yuru", metre: m * 3 + 1 }])).toMatchObject({ isi: 17, yol: 1 });
  });

  it("sıfırın altına inmez ve sıfırda yavaşlatır", () => {
    const d = oyna([{ tur: "yuru", metre: 10_000 }]);
    expect(d.isi).toBe(0);
    expect(hizCarpani(d, k)).toBe(ayarlar.isi.usumeHizCarpani);
    expect(hizCarpani(yeniDurum(k), k)).toBe(1);
  });

  it("mangal bir kez ısıtır", () => {
    expect(oyna([{ tur: "isin" }, { tur: "isin" }]).isi).toBe(20 + ayarlar.isi.mangal);
  });

  it("üst sınırı geçmez", () => {
    const d = { ...yeniDurum(k), isi: ayarlar.isi.enCok };
    expect(oyna([{ tur: "isin" }], d).isi).toBe(ayarlar.isi.enCok);
  });

  it("sahnenin yolu, mangalsız bile ısıyı bitirmez", () => {
    expect(oyna([{ tur: "yuru", metre: 90 }]).isi).toBeGreaterThan(10);
  });
});

describe("akış", () => {
  it("sırası gelmeyen eylem durumu değiştirmez", () => {
    const d = yeniDurum(k);
    for (const tur of ["trenYanasti", "eveGir", "treneBin"] as const) {
      expect(uygula(d, { tur }, k)).toBe(d);
    }
    expect(uygula(d, { tur: "kararVer", karar: "donmus-sofra", secenek: "A" }, k)).toBe(d);
  });

  it("ara sahnede yürünmez", () => {
    const d = oyna([{ tur: "saatDurdu" }]);
    expect(uygula(d, { tur: "yuru", metre: 50 }, k)).toBe(d);
  });

  it("baştan sona biter", () => {
    const d = oyna([...sofrayaKadar, { tur: "kararVer", karar: "donmus-sofra", secenek: "A" }, { tur: "treneBin" }]);
    expect(d.adim).toBe("bitti");
  });
});

describe("donmuş sofra", () => {
  const sec = (secenek: "A" | "B"): Durum =>
    oyna([...sofrayaKadar, { tur: "kararVer", karar: "donmus-sofra", secenek }]);

  it("A: ısı aynı kalır, kardeş finalde arar", () => {
    expect(sec("A")).toMatchObject({ isi: 20, izler: ["kardes-finalde-arar"], adim: "balkon" });
  });

  it("B: 5 ısı verir", () => {
    expect(sec("B")).toMatchObject({ isi: 25, izler: ["bardak-kirilacak"] });
  });

  it("ikinci kez seçilemez", () => {
    const d = sec("A");
    expect(uygula(d, { tur: "kararVer", karar: "donmus-sofra", secenek: "B" }, k)).toBe(d);
  });
});
