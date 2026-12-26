import * as THREE from "three";
import type { Gorunus } from "../veri";
import { parca, RENK } from "./yapi";

/** Bütün kahramanlarda aynı kemik adları. Blender modelleri de bu adlarla gelecek. */
export type Kemik = "govde" | "bas" | "kolSol" | "kolSag" | "bacakSol" | "bacakSag";

export type Figur = {
  kok: THREE.Group;
  kemik: Record<Kemik, THREE.Group>;
  /** Sağ elin ucu. */
  el: THREE.Object3D;
  /** Yürüyüş: `hiz` 0 durur, 1 tam adım. */
  oynat(dt: number, hiz: number): void;
  otur(): void;
};

const kapsul = (r: number, boy: number): THREE.CapsuleGeometry =>
  new THREE.CapsuleGeometry(r, Math.max(0.01, boy - 2 * r), 4, 12);
const kure = (r: number): THREE.SphereGeometry => new THREE.SphereGeometry(r, 18, 14);

export function camNar(r: number, renk: THREE.Material | string = RENK.kirmizi): THREE.Group {
  const g = new THREE.Group();
  g.add(parca(kure(r), renk));
  const tac = parca(new THREE.CylinderGeometry(r * 0.42, r * 0.2, r * 0.5, 6, 1, true), RENK.altin, 0, r * 1.12);
  (tac.material as THREE.Material).side = THREE.DoubleSide;
  g.add(tac);
  return g;
}

export function figurKur(g: Gorunus): Figur {
  const kok = new THREE.Group();
  const b = g.boy;
  const e = g.en;
  const kedi = g.govde === "kedi";
  const bacakBoy = kedi ? b * 0.3 : b * 0.24;

  const kemik = {} as Record<Kemik, THREE.Group>;
  const kemikEkle = (ad: Kemik, ust: THREE.Object3D, x: number, y: number, z = 0): THREE.Group => {
    const n = new THREE.Group();
    n.name = ad;
    n.position.set(x, y, z);
    ust.add(n);
    return (kemik[ad] = n);
  };

  const govde = kemikEkle("govde", kok, 0, bacakBoy);
  const el = new THREE.Group();

  if (kedi) {
    const sirt = parca(kure(b * 0.42), g.ana, 0, b * 0.26);
    sirt.scale.set(0.85 * e, 0.8, 1.25);
    govde.add(sirt);
    // Duman kuyruk: yukarı doğru büyüyüp dağılan toplar
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      govde.add(
        parca(kure(b * (0.09 + 0.09 * Math.sin(t * 2.6))), i < 3 ? g.ana : g.sacRengi, Math.sin(t * 4) * b * 0.12, b * (0.35 + t * 0.85), -b * (0.5 + t * 0.16)),
      );
    }
    const bas = kemikEkle("bas", govde, 0, b * 0.55, b * 0.45);
    bas.add(parca(kure(b * 0.3), g.ana));
    for (const y of [-1, 1]) {
      const kulak = parca(new THREE.ConeGeometry(b * 0.11, b * 0.24, 4), g.ana, y * b * 0.17, b * 0.29);
      kulak.rotation.z = -y * 0.3;
      bas.add(kulak);
      const goz = parca(kure(b * 0.07), new THREE.MeshBasicMaterial({ color: g.vurgu }), y * b * 0.12, b * 0.04, b * 0.25);
      goz.scale.set(1, 1.2, 0.5);
      bas.add(goz);
    }
    // Ön ayaklar kol, arka ayaklar bacak kemiği
    for (const [ad, x, z] of [["kolSol", -1, 1], ["kolSag", 1, 1], ["bacakSol", -1, -1], ["bacakSag", 1, -1]] as const) {
      const k = kemikEkle(ad, kok, x * b * 0.2 * e, bacakBoy + b * 0.05, z * b * 0.3);
      k.add(parca(kapsul(b * 0.085, bacakBoy + b * 0.05), g.ana, 0, -(bacakBoy + b * 0.05) / 2));
    }
    kemik.kolSag.add(el);
  } else {
    const basR = b * (g.govde === "uzun" ? 0.135 : 0.165);
    const govdeBoy = b - bacakBoy - basR * 1.75;
    let omuz: number;

    if (g.govde === "koni") {
      const altR = b * 0.27 * e;
      omuz = b * 0.11 * e;
      const profil = [[0, -0.05], [altR, 0], [altR * 1.02, 0.05], [altR * 0.72, govdeBoy * 0.5], [omuz, govdeBoy * 0.96], [0, govdeBoy]];
      const palto = parca(new THREE.LatheGeometry(profil.map(([x, y]) => new THREE.Vector2(x, y)), 20), g.ana);
      govde.add(palto);
      govde.add(parca(new THREE.TorusGeometry(altR, b * 0.028, 8, 24).rotateX(Math.PI / 2), g.vurgu, 0, 0.04));
      for (const t of [0.35, 0.58]) {
        govde.add(parca(kure(b * 0.022), g.vurgu, 0, govdeBoy * t, altR * (1.03 - t * 0.6)));
      }
    } else {
      const kare = g.govde === "kare";
      const en = b * (kare ? 0.4 : 0.24) * e;
      const derin = b * (kare ? 0.29 : 0.19) * e;
      omuz = en / 2;
      const palto = parca(new THREE.CylinderGeometry(0.62, 0.7, govdeBoy, 4, 1).rotateY(Math.PI / 4), g.ana, 0, govdeBoy / 2);
      palto.scale.set(en, 1, derin);
      govde.add(palto);
      if (kare) {
        // Göğüslü iş önlüğü
        govde.add(parca(new THREE.BoxGeometry(en * 0.6, govdeBoy * 0.62, 0.03), g.vurgu, 0, govdeBoy * 0.36, derin * 0.49));
        govde.add(parca(new THREE.BoxGeometry(en * 1.05, b * 0.05, derin * 1.05), g.vurgu, 0, govdeBoy * 0.12));
      } else {
        // Uzun hattı bölen atkı
        govde.add(parca(new THREE.BoxGeometry(en * 0.3, govdeBoy * 0.55, 0.05), g.vurgu, en * 0.2, govdeBoy * 0.66, derin * 0.5));
      }
    }
    govde.add(parca(new THREE.TorusGeometry(basR * 0.62, basR * 0.26, 8, 16).rotateX(Math.PI / 2), g.vurgu, 0, govdeBoy));

    const bas = kemikEkle("bas", govde, 0, govdeBoy + basR * 0.85);
    bas.add(parca(kure(basR), g.ten));
    bas.add(parca(kure(basR * 0.16), g.ten, 0, -basR * 0.1, basR * 1.0));
    for (const y of [-1, 1]) {
      const goz = parca(kure(basR * 0.13), RENK.koyu, y * basR * 0.36, basR * 0.1, basR * 0.89);
      goz.scale.set(0.9, 1.35, 0.5);
      bas.add(goz);
    }

    if (g.sac !== "yok") {
      const tepe = parca(new THREE.SphereGeometry(basR * 1.09, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), g.sacRengi);
      tepe.rotation.x = -0.42;
      bas.add(tepe);
      if (g.sac === "kut") {
        const kut = parca(new THREE.CylinderGeometry(basR * 1.06, basR * 1.2, basR * 1.2, 16, 1, true, Math.PI * 0.32, Math.PI * 1.36), g.sacRengi, 0, -basR * 0.35);
        (kut.material as THREE.Material).side = THREE.DoubleSide;
        bas.add(kut);
      } else if (g.sac === "topuz") {
        bas.add(parca(kure(basR * 0.46), g.sacRengi, 0, basR * 0.55, -basR * 1.05));
      } else if (g.sac === "orgu") {
        for (let i = 0; i < 6; i++) {
          bas.add(parca(kure(basR * (0.34 - i * 0.03)), i === 5 ? g.vurgu : g.sacRengi, 0, -basR * (0.1 + i * 0.5), -basR * (1.05 + Math.sin(i * 0.6) * 0.18)));
        }
      }
    }
    if (g.baslik === "bere") {
      const bere = parca(new THREE.SphereGeometry(basR * 1.2, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.47), g.ana, 0, basR * 0.3);
      bas.add(bere);
      bas.add(parca(new THREE.TorusGeometry(basR * 1.1, basR * 0.2, 8, 20).rotateX(Math.PI / 2), g.vurgu, 0, basR * 0.46));
      bas.add(parca(kure(basR * 0.34), g.vurgu, 0, basR * 1.62));
    } else if (g.baslik === "kasket") {
      const kasket = parca(new THREE.CylinderGeometry(basR * 1.28, basR * 1.08, basR * 0.55, 16), g.vurgu, 0, basR * 0.86);
      bas.add(kasket);
      const siper = parca(new THREE.CylinderGeometry(basR * 0.95, basR * 0.95, basR * 0.12, 16), g.vurgu, 0, basR * 0.62, basR * 0.65);
      siper.rotation.x = 0.18;
      bas.add(siper);
    }

    const kolBoy = govdeBoy * 0.78;
    const kolR = b * 0.047 * Math.sqrt(e);
    for (const [ad, y] of [["kolSol", 1], ["kolSag", -1]] as const) {
      const kol = kemikEkle(ad, govde, y * (omuz + kolR * 0.5), govdeBoy * 0.9);
      kol.rotation.z = y * (g.govde === "koni" ? 0.42 : 0.16);
      kol.add(parca(kapsul(kolR, kolBoy), g.ana, 0, -kolBoy / 2));
      kol.add(parca(kure(kolR * 1.25), g.vurgu, 0, -kolBoy));
      if (ad === "kolSag") {
        el.position.y = -kolBoy;
        kol.add(el);
      }
    }
    for (const [ad, y] of [["bacakSol", 1], ["bacakSag", -1]] as const) {
      const bacak = kemikEkle(ad, kok, y * b * 0.08 * e, bacakBoy + 0.03);
      bacak.add(parca(kapsul(b * 0.05 * e, bacakBoy), RENK.koyu, 0, -bacakBoy / 2));
      const bot = parca(kure(b * 0.068 * e), RENK.koyu, 0, -bacakBoy + b * 0.02, b * 0.02);
      bot.scale.set(1, 0.7, 1.45);
      bacak.add(bot);
    }

    if (g.esya === "nar") {
      const nar = camNar(b * 0.1, new THREE.MeshBasicMaterial({ color: "#ff5a4d" }));
      nar.position.set(0, -b * 0.2, 0.03);
      el.add(nar);
      el.add(parca(new THREE.CylinderGeometry(0.008, 0.008, b * 0.08), RENK.altin, 0, -b * 0.05, 0.03));
      const isik = new THREE.PointLight("#ff8a5c", 5, 6, 1.6);
      isik.position.copy(nar.position);
      el.add(isik);
    } else if (g.esya === "anahtar") {
      // Sırtta çapraz duran, boyu kadar anahtar
      const a = new THREE.Group();
      const demir = "#b9a7ab";
      a.add(parca(new THREE.BoxGeometry(b * 0.09, b * 0.72, b * 0.05), demir));
      const agiz = parca(new THREE.TorusGeometry(b * 0.12, b * 0.045, 6, 12, Math.PI * 1.45), demir, 0, b * 0.46);
      agiz.rotation.z = Math.PI * 0.78;
      a.add(agiz);
      a.add(parca(new THREE.TorusGeometry(b * 0.08, b * 0.035, 6, 12), demir, 0, -b * 0.42));
      a.position.set(0, govdeBoy * 0.62, -b * 0.24 * e);
      a.rotation.z = -0.65;
      govde.add(a);
    } else if (g.esya === "harita") {
      const tup = new THREE.Group();
      tup.add(parca(new THREE.CylinderGeometry(b * 0.05, b * 0.05, b * 0.46, 12), "#b3743c"));
      for (const y of [-1, 1]) tup.add(parca(new THREE.CylinderGeometry(b * 0.058, b * 0.058, b * 0.05, 12), RENK.altin, 0, y * b * 0.23));
      tup.position.set(0, govdeBoy * 0.62, -b * 0.17);
      tup.rotation.z = 0.7;
      govde.add(tup);
    }
  }

  let faz = 0;
  let siddet = 0;
  const kolAcisi = { sol: kemik.kolSol.rotation.x, sag: g.esya === "nar" ? -0.75 : 0 };
  kemik.kolSag.rotation.x = kolAcisi.sag;
  const govdeY = govde.position.y;

  return {
    kok,
    kemik,
    el,
    oynat(dt, hiz) {
      siddet += (hiz - siddet) * Math.min(1, dt * 12);
      faz += dt * (kedi ? 16 : 11) * (0.35 + 0.65 * hiz);
      const s = Math.sin(faz) * siddet;
      kemik.bacakSol.rotation.x = s * 0.75;
      kemik.bacakSag.rotation.x = -s * 0.75;
      kemik.kolSol.rotation.x = kolAcisi.sol - s * 0.55;
      kemik.kolSag.rotation.x = kolAcisi.sag + s * (g.esya === "nar" ? 0.12 : 0.55);
      govde.position.y = govdeY + Math.abs(Math.cos(faz)) * siddet * b * 0.03;
      govde.rotation.z = s * 0.05;
      kemik.bas.rotation.z = -s * 0.04;
    },
    otur() {
      kemik.bacakSol.rotation.x = kemik.bacakSag.rotation.x = -1.45;
      kemik.kolSol.rotation.x = kemik.kolSag.rotation.x = -0.9;
    },
  };
}
