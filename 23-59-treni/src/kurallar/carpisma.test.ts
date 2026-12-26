import { expect, it } from "vitest";
import { yerlestir, type Alan } from "./carpisma";
import { rastgele } from "./rastgele";

const alan: Alan = { x0: -5, x1: 5, z0: -5, z1: 5 };

it("daireden ve kutudan dışarı iter", () => {
  expect(yerlestir({ x: 0.5, z: 0 }, 0.5, [{ tur: "daire", x: 0, z: 0, r: 1 }], alan)).toEqual({ x: 1.5, z: 0 });
  expect(yerlestir({ x: 0, z: 0 }, 0.5, [{ tur: "daire", x: 0, z: 0, r: 1 }], alan)).toEqual({ x: 0, z: 1.5 });
  expect(yerlestir({ x: 0.1, z: 0.9 }, 0.5, [{ tur: "kutu", x: 0, z: 0, en: 4, boy: 2 }], alan)).toEqual({ x: 0.1, z: 1.5 });
});

it("alanın dışına bırakmaz", () => {
  expect(yerlestir({ x: 40, z: -40 }, 0.5, [], alan)).toEqual({ x: 4.5, z: -4.5 });
});

it("aynı tohum aynı diziyi verir", () => {
  const dizi = (t: number): number[] => Array.from({ length: 5 }, rastgele(t));
  expect(dizi(2359)).toEqual(dizi(2359));
  expect(dizi(2359)).not.toEqual(dizi(2360));
  expect(dizi(2359).every((v) => v >= 0 && v < 1)).toBe(true);
});
