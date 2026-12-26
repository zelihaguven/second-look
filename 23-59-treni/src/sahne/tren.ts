import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Isiltilar, parca, RENK, Yigin } from "./yapi";

export const BALKON = { y: 10.4, z: -58.1 };
const HAT_Z = -56.6;
const RAY_Y = BALKON.y - 0.35;
const VAGON_ARA = 7;
const AMPUL_RENKLERI = [RENK.altin, RENK.kirmizi, "#4fc3a1", RENK.kar, "#ff8fa3"];

const pencere = new THREE.MeshBasicMaterial({ color: "#ffd98a" });

function vagon(renk: string, serit: string): THREE.Group {
  const g = new THREE.Group();
  g.add(parca(new RoundedBoxGeometry(2.4, 2.5, 6, 4, 0.55), renk, 0, 1.75));
  g.add(parca(new THREE.BoxGeometry(2.46, 0.22, 5), serit, 0, 1.05));
  g.add(parca(new THREE.BoxGeometry(1.7, 0.35, 6.9), RENK.koyu, 0, 0.42));
  const cam = new Yigin();
  for (const yan of [-1, 1]) {
    for (const z of [-2, -1, 1, 2]) {
      cam.ekle(new THREE.CircleGeometry(0.36, 20), "#ffffff", { p: [yan * 1.215, 2.05, z], r: [0, (yan * Math.PI) / 2, 0] });
    }
  }
  const camlar = cam.ag(pencere);
  camlar.castShadow = false;
  g.add(camlar);
  // Kapı
  for (const yan of [-1, 1]) g.add(parca(new THREE.BoxGeometry(0.06, 1.75, 0.95), serit, yan * 1.19, 1.5, 0));
  const teker = new Yigin();
  for (const yan of [-0.85, 0.85]) {
    for (const z of [-2.2, -1.2, 1.2, 2.2]) {
      teker.ekle(new THREE.CylinderGeometry(0.4, 0.4, 0.16, 16).rotateZ(Math.PI / 2), RENK.altin, { p: [yan, 0.4, z] });
    }
  }
  g.add(teker.ag());
  return g;
}

/** Çay, Sera, Atölye, Harita, Boş: her vagon çatısından tanınır. */
export function vagonKur(tur: "cay" | "sera" | "atolye" | "harita" | "bos"): THREE.Group {
  switch (tur) {
    case "cay": {
      const g = vagon("#d9632e", RENK.kar);
      const bardak = [[0, 0], [0.42, 0], [0.5, 0.2], [0.3, 0.6], [0.34, 0.85], [0.52, 1.25]].map(([x, y]) => new THREE.Vector2(x, y));
      g.add(parca(new THREE.LatheGeometry(bardak, 20), "#b3261e", 0, 3.05));
      g.add(parca(new THREE.CylinderGeometry(0.72, 0.6, 0.1, 20), RENK.altin, 0, 3.05));
      return g;
    }
    case "sera": {
      const g = vagon(RENK.cam, RENK.altin);
      const kubbe = parca(
        new THREE.CapsuleGeometry(1.0, 3.2, 6, 20).rotateX(Math.PI / 2),
        new THREE.MeshToonMaterial({ color: "#bfe8d4", transparent: true, opacity: 0.45 }),
        0,
        2.95,
      );
      kubbe.castShadow = false;
      g.add(kubbe);
      for (const z of [-1.5, 0, 1.5]) g.add(parca(new THREE.SphereGeometry(0.45, 12, 10), z ? "#3c8f63" : RENK.kirmizi, 0, 3.3, z));
      return g;
    }
    case "atolye": {
      const g = vagon("#2b7a8c", "#c8742c");
      for (const [z, r] of [[-0.9, 0.75], [0.7, 0.5]] as const) {
        g.add(parca(new THREE.CylinderGeometry(r, r, 0.3, 8).rotateZ(Math.PI / 2), RENK.altin, 0, 3.1 + r * 0.6, z));
      }
      return g;
    }
    case "harita": {
      const g = vagon("#efdcc4", RENK.kirmizi);
      g.add(parca(new THREE.CylinderGeometry(0.34, 0.34, 4.2, 14).rotateX(Math.PI / 2), "#b3743c", 0, 3.3));
      for (const z of [-2.1, 2.1]) g.add(parca(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 14).rotateX(Math.PI / 2), RENK.altin, 0, 3.3, z));
      return g;
    }
    case "bos":
      return vagon("#8e3b76", RENK.kar);
  }
}

function lokomotif(): THREE.Group {
  const g = new THREE.Group();
  g.add(parca(new THREE.BoxGeometry(1.9, 0.4, 6.6), RENK.koyu, 0, 0.5));
  const kazan = parca(new THREE.CapsuleGeometry(1.15, 3, 8, 24).rotateX(Math.PI / 2), RENK.kirmizi, 0, 1.85, 0.9);
  g.add(kazan);
  for (const z of [-0.3, 1.1, 2.3]) g.add(parca(new THREE.TorusGeometry(1.17, 0.09, 8, 28), RENK.altin, 0, 1.85, z));
  g.add(parca(new RoundedBoxGeometry(2.5, 2.9, 2.1, 4, 0.35), "#b3261e", 0, 2.0, -2.1));
  g.add(parca(new RoundedBoxGeometry(2.9, 0.35, 2.6, 3, 0.16), RENK.kar, 0, 3.5, -2.1));
  for (const yan of [-1, 1]) {
    const c = parca(new THREE.CircleGeometry(0.5, 22), pencere, yan * 1.26, 2.4, -2.1);
    c.rotation.y = (yan * Math.PI) / 2;
    c.castShadow = false;
    g.add(c);
  }
  // Nar biçimli baca
  const baca = [[0.24, 0], [0.24, 0.4], [0.62, 0.85], [0.6, 1.2], [0.26, 1.5], [0.46, 1.95]].map(([x, y]) => new THREE.Vector2(x, y));
  const b = parca(new THREE.LatheGeometry(baca, 18), RENK.altin, 0, 2.85, 1.6);
  (b.material as THREE.Material).side = THREE.DoubleSide;
  g.add(b);
  const fener = parca(new THREE.SphereGeometry(0.5, 18, 14), new THREE.MeshBasicMaterial({ color: "#fff3cf" }), 0, 1.95, 3.45);
  fener.castShadow = false;
  g.add(fener);
  const tekerler = new Yigin();
  for (const yan of [-0.95, 0.95]) {
    for (const [z, r] of [[-1.9, 0.72], [-0.2, 0.72], [1.4, 0.45], [2.4, 0.45]] as const) {
      tekerler.ekle(new THREE.CylinderGeometry(r, r, 0.18, 18).rotateZ(Math.PI / 2), RENK.altin, { p: [yan, r, z] });
      tekerler.ekle(new THREE.CylinderGeometry(r * 0.4, r * 0.4, 0.22, 12).rotateZ(Math.PI / 2), RENK.kirmizi, { p: [yan, r, z] });
    }
  }
  g.add(tekerler.ag());
  return g;
}

export type Hat = {
  grup: THREE.Group;
  ampuller: Isiltilar;
  /** Lokomotifin balkonda durduğu yol uzunluğu. */
  durak: number;
  boy: number;
  /** 0: ampuller tellerde, 1: hepsi rayda. */
  donustur(p: number): void;
  /** Lokomotifi yolun `s` metresine koyar; başlangıçtan geride kalan vagon görünmez. */
  tren(s: number): void;
  nokta(s: number): THREE.Vector3;
  /** Rayda koşan ışık. */
  oynat(t: number): void;
};

/** `teller`: sokaktaki ampullerin yerleri. Tren hattı kurulurken buradan kalkarlar. */
export function hatKur(teller: THREE.Vector3[]): Hat {
  const v = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
  const yol = new THREE.CatmullRomCurve3(
    [
      v(-70, 62, -205), v(-20, 46, -165), v(28, 34, -128), v(46, 25, -92), v(40, 19.5, -60), v(24, 16.5, -34),
      v(2, 14.8, -19), v(-22, 13.4, -20), v(-37, 12, -36), v(-34, RAY_Y + 0.3, -52), v(-22, RAY_Y, HAT_Z),
      v(0, RAY_Y, HAT_Z), v(20, RAY_Y, HAT_Z), v(44, 13, -62), v(66, 22, -90), v(60, 38, -140), v(20, 58, -200),
    ],
    false,
    "centripetal",
  );
  yol.arcLengthDivisions = 1200;
  const boy = yol.getLength();
  const nokta = (s: number): THREE.Vector3 => yol.getPointAt(THREE.MathUtils.clamp(s / boy, 0, 1));

  // Çay vagonu balkon kapısının önünde dursun: lokomotif x = VAGON_ARA
  let durak = 0;
  for (let s = boy * 0.4, enYakin = Infinity; s < boy; s += 0.1) {
    const p = nokta(s);
    const d = Math.abs(p.x - VAGON_ARA) + Math.abs(p.z - HAT_Z);
    if (d < enYakin) [enYakin, durak] = [d, s];
  }

  const grup = new THREE.Group();

  // Ray: iki sıra ampul
  const ARALIK = 1.15;
  const sira = Math.floor(boy / ARALIK);
  const adet = sira * 2;
  const ampuller = new Isiltilar(adet);
  const hedef: THREE.Vector3[] = [];
  const yan = new THREE.Vector3();
  for (let i = 0; i < sira; i++) {
    const p = nokta(i * ARALIK);
    yan.copy(yol.getTangentAt((i * ARALIK) / boy)).cross(THREE.Object3D.DEFAULT_UP).normalize();
    hedef.push(p.clone().addScaledVector(yan, 0.85), p.clone().addScaledVector(yan, -0.85));
  }
  // Tellerdeki ampuller, rayın sokağa yakın bölümüne gider; kalan raylar yerinde yanar.
  const yakin = hedef.map((_, i) => i).filter((i) => Math.abs(i / 2 * ARALIK - durak * 0.8) < teller.length * ARALIK / 4);
  const kaynak = new Map<number, THREE.Vector3>();
  teller.forEach((t, i) => yakin[i] !== undefined && kaynak.set(yakin[i], t));
  const renk = (i: number): string => AMPUL_RENKLERI[(i >> 1) % AMPUL_RENKLERI.length];
  hedef.forEach((h, i) => ampuller.koy(i, kaynak.get(i) ?? h, renk(i), kaynak.has(i) ? 0.55 : 0));
  grup.add(ampuller.nesne);

  const traversler = new THREE.InstancedMesh(new THREE.BoxGeometry(2.1, 0.1, 0.22), new THREE.MeshBasicMaterial({ color: "#8d2c3f" }), sira);
  traversler.frustumCulled = false;
  const m = new THREE.Object3D();
  for (let i = 0; i < sira; i++) {
    m.position.copy(nokta(i * ARALIK)).y -= 0.12;
    m.lookAt(nokta(i * ARALIK + 1));
    m.updateMatrix();
    traversler.setMatrixAt(i, m.matrix);
  }
  traversler.count = 0;
  grup.add(traversler);

  const p = new THREE.Vector3();
  const donustur = (oran: number): void => {
    const dalga = 0.35;
    for (let i = 0; i < adet; i++) {
      const gecikme = (i / adet) * (1 - dalga);
      const t = THREE.MathUtils.smootherstep((oran - gecikme) / dalga, 0, 1);
      const k = kaynak.get(i);
      if (k) {
        p.lerpVectors(k, hedef[i], t);
        p.y += Math.sin(t * Math.PI) * (2.5 + (i % 5));
        ampuller.konum.setXYZ(i, p.x, p.y, p.z);
        ampuller.boyut.setX(i, 0.55 + 0.25 * t);
      } else ampuller.boyut.setX(i, 0.8 * t);
    }
    ampuller.konum.needsUpdate = ampuller.boyut.needsUpdate = true;
    traversler.count = Math.floor(sira * THREE.MathUtils.clamp((oran - dalga) / (1 - dalga), 0, 1));
  };

  const dizi = [lokomotif(), vagonKur("cay"), vagonKur("sera"), vagonKur("atolye"), vagonKur("harita"), vagonKur("bos")];
  for (const a of dizi) {
    a.visible = false;
    grup.add(a);
  }
  const isik = new THREE.PointLight("#ffcf87", 0, 26, 1.3);
  grup.add(isik);

  const taban = new THREE.Color();
  return {
    grup,
    ampuller,
    durak,
    boy,
    nokta,
    donustur,
    tren(s) {
      dizi.forEach((a, i) => {
        const yer = s - i * VAGON_ARA;
        a.visible = yer > 1 && yer < boy - 4;
        if (!a.visible) return;
        a.position.copy(nokta(yer));
        a.lookAt(nokta(yer + 1.5));
      });
      isik.intensity = dizi[0].visible ? 40 : 0;
      isik.position.copy(nokta(s + 8)).y += 1;
    },
    oynat(t) {
      for (let i = 0; i < adet; i++) {
        taban.set(renk(i)).multiplyScalar(0.7 + 0.5 * Math.max(0, Math.sin(t * 5 - (i >> 1) * 0.5)));
        ampuller.renk.setXYZ(i, taban.r, taban.g, taban.b);
      }
      ampuller.renk.needsUpdate = true;
    },
  };
}
