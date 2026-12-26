export type Nokta = { x: number; z: number };
export type Engel =
  | { tur: "daire"; x: number; z: number; r: number }
  | { tur: "kutu"; x: number; z: number; en: number; boy: number };
export type Alan = { x0: number; x1: number; z0: number; z1: number };

const sinirla = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** Yarıçapı `r` olan yürüyeni engellerin dışına iter ve alanın içinde tutar. */
export function yerlestir(p: Nokta, r: number, engeller: readonly Engel[], alan: Alan): Nokta {
  let { x, z } = p;
  for (const e of engeller) {
    if (e.tur === "daire") {
      const dx = x - e.x;
      const dz = z - e.z;
      const uzaklik = Math.hypot(dx, dz);
      const enAz = r + e.r;
      if (uzaklik >= enAz) continue;
      if (uzaklik === 0) {
        z = e.z + enAz;
        continue;
      }
      x = e.x + (dx / uzaklik) * enAz;
      z = e.z + (dz / uzaklik) * enAz;
    } else {
      const gx = e.en / 2 + r - Math.abs(x - e.x);
      const gz = e.boy / 2 + r - Math.abs(z - e.z);
      if (gx <= 0 || gz <= 0) continue;
      if (gx < gz) x += x < e.x ? -gx : gx;
      else z += z < e.z ? -gz : gz;
    }
  }
  return { x: sinirla(x, alan.x0 + r, alan.x1 - r), z: sinirla(z, alan.z0 + r, alan.z1 - r) };
}
