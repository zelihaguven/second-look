import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { yeniDurum } from "../kurallar/durum";
import { ayarlar, kararlar, karakterler } from ".";

// Karakterler değişecek: adları yalnızca karakterler.json'da durmalı.
describe("karakterler değiştirilebilir", () => {
  const kok = join(import.meta.dirname, "..");
  const dosyalar = readdirSync(kok, { recursive: true, encoding: "utf8" }).filter(
    (d) => /\.(ts|json|css)$/.test(d) && !d.includes(".test.") && !d.endsWith("karakterler.json"),
  );

  it.each(Object.values(karakterler).map((c) => c.ad))("%s adı başka dosyada geçmez", (ad) => {
    const kelime = new RegExp(`(?<!\\p{L})${ad}(?!\\p{L})`, "u");
    expect(dosyalar.filter((d) => kelime.test(readFileSync(join(kok, d), "utf8")))).toEqual([]);
  });

  it("oynanabilir herkesle oyun başlar", () => {
    for (const [id, c] of Object.entries(karakterler)) {
      const kurallar = { ayarlar: { ...ayarlar, kahraman: id }, karakterler, kararlar };
      if (!c.oynanabilir) expect(() => yeniDurum(kurallar)).toThrow();
      else {
        expect(yeniDurum(kurallar).kahraman).toBe(id);
        expect(c.tutulmamisSoz).toBeTruthy();
      }
    }
  });
});
