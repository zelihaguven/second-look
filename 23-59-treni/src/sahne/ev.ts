import * as THREE from "three";
import type { Alan, Engel } from "../kurallar/carpisma";
import type { Gorunus } from "../veri";
import { camNar, figurKur, type Figur } from "./karakter";
import { vagonKur } from "./tren";
import { Isiltilar, parca, RENK, Yigin } from "./yapi";

export type Ev = {
  kok: THREE.Group;
  engeller: Engel[];
  alan: Alan;
  giris: THREE.Vector3;
  yerler: { bardak: THREE.Vector3; soba: THREE.Vector3; balkon: THREE.Vector3 };
  bardak: THREE.Object3D;
  bardakMasada: THREE.Vector3;
  kor: THREE.Object3D;
  makinist: Figur;
  isiltilar: Isiltilar;
  /** 0 kapalı, 1 açık. */
  kapi(p: number): void;
};

const MASA = { x: -1.3, z: 0.3, en: 3.1, derin: 1.5, y: 0.78 };

export function evKur(aile: Gorunus[], makinistGorunus: Gorunus): Ev {
  const kok = new THREE.Group();
  const y = new Yigin();
  const engeller: Engel[] = [];

  // Oda: çatı katı, ön duvarı açık
  for (let i = 0; i < 10; i++) y.kutu(i % 2 ? "#94604a" : "#87543f", 1.0, 0.2, 7, { p: [-4.5 + i, -0.1, 0] });
  const duvar = new THREE.Shape([[-5, 0], [5, 0], [5, 2], [0, 5.2], [-5, 2]].map(([a, b]) => new THREE.Vector2(a, b)));
  duvar.holes.push(new THREE.Path([[-1.1, 0.02], [-1.1, 2.55], [1.1, 2.55], [1.1, 0.02]].map(([a, b]) => new THREE.Vector2(a, b))));
  y.ekle(new THREE.ExtrudeGeometry(duvar, { depth: 0.2, bevelEnabled: false }), "#8a4a68", { p: [0, 0, -3.7] });
  for (const s of [-1, 1]) {
    y.kutu("#7d4260", 0.2, 2, 7, { p: [s * 5.1, 1, 0] });
    y.kutu("#6b3450", 5.95, 0.2, 7, { p: [s * 2.5, 3.7, 0], r: [0, 0, -s * Math.atan2(3.2, 5)] });
    for (const z of [-2, 0.4, 2.8]) y.kutu("#5b2320", 5.9, 0.16, 0.2, { p: [s * 2.45, 3.55, z], r: [0, 0, -s * Math.atan2(3.2, 5)] });
    y.kutu(RENK.kar, 0.12, 2.65, 0.3, { p: [s * 1.15, 1.32, -3.6] });
  }
  y.kutu(RENK.kar, 2.5, 0.14, 0.3, { p: [0, 2.6, -3.6] });
  y.ekle(new THREE.CylinderGeometry(2.3, 2.3, 0.03, 32), "#c98a3d", { p: [MASA.x, 0.015, MASA.z], s: [1.15, 1, 0.8] });
  y.ekle(new THREE.CylinderGeometry(1.9, 1.9, 0.04, 32), RENK.gece, { p: [MASA.x, 0.018, MASA.z], s: [1.15, 1, 0.8] });

  // Sofra
  y.kutu(RENK.kar, MASA.en, 0.08, MASA.derin, { p: [MASA.x, MASA.y - 0.04, MASA.z] });
  y.kutu("#eed8cf", MASA.en + 0.04, 0.3, MASA.derin + 0.04, { p: [MASA.x, MASA.y - 0.2, MASA.z] });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) y.kutu("#5b2320", 0.1, 0.7, 0.1, { p: [MASA.x + a * 1.4, 0.35, MASA.z + b * 0.6] });
  const tabak = (x: number, z: number): void => {
    y.ekle(new THREE.CylinderGeometry(0.2, 0.14, 0.04, 18), RENK.kirmizi, { p: [x, MASA.y + 0.02, z] });
    y.ekle(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 16), "#f3c98a", { p: [x, MASA.y + 0.03, z] });
  };
  tabak(MASA.x - 1.15, MASA.z);
  tabak(MASA.x - 0.1, MASA.z - 0.48);
  tabak(MASA.x + 1.15, MASA.z);
  tabak(MASA.x + 0.1, MASA.z + 0.48); // Kahramanın boş yeri
  y.ekle(new THREE.CylinderGeometry(0.34, 0.28, 0.24, 18), RENK.cam, { p: [MASA.x - 0.35, MASA.y + 0.12, MASA.z] });
  y.ekle(new THREE.SphereGeometry(0.28, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), "#e8b45f", { p: [MASA.x - 0.35, MASA.y + 0.22, MASA.z], s: [1, 0.5, 1] });
  for (const [x, z] of [[0.35, 0.05], [0.5, -0.12], [0.56, 0.12]]) {
    const n = camNar(0.1);
    n.position.set(MASA.x + x, MASA.y + 0.1, MASA.z + z);
    kok.add(n);
  }
  for (const x of [-0.8, 0.85]) y.ekle(new THREE.CylinderGeometry(0.035, 0.04, 0.3, 8), "#ff8fa3", { p: [MASA.x + x, MASA.y + 0.15, MASA.z - 0.1] });
  const sandalye = (x: number, z: number, aci: number): void => {
    const u = new THREE.Matrix4().makeRotationY(aci).setPosition(x, 0, z);
    y.kutu("#5b2320", 0.5, 0.08, 0.5, { p: [0, 0.42, 0] }, u);
    y.kutu("#5b2320", 0.5, 0.75, 0.07, { p: [0, 0.78, -0.25] }, u);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) y.kutu("#5b2320", 0.06, 0.42, 0.06, { p: [a * 0.2, 0.21, b * 0.2] }, u);
  };
  sandalye(MASA.x + 0.1, MASA.z + 1.15, Math.PI);

  // Aile: kapının iki yanında ve masanın ardında, donmuş
  const yerler = [
    { x: MASA.x - 0.1, z: MASA.z - 1.1, aci: 0 },
    { x: MASA.x - 1.95, z: MASA.z, aci: Math.PI / 2 },
    { x: MASA.x + 1.95, z: MASA.z, aci: -Math.PI / 2 },
  ];
  const figurler = aile.slice(0, 3).map((g, i) => {
    const { x, z, aci } = yerler[i];
    const f = figurKur(g);
    f.otur();
    f.kok.position.set(x, 0.46 - g.boy * 0.22, z);
    f.kok.rotation.y = aci;
    kok.add(f.kok);
    sandalye(x, z, aci);
    return f;
  });
  figurler[0]?.kemik.bas.rotation.set(0.1, 0.5, 0);
  figurler[1]?.kemik.bas.rotation.set(-0.15, 0.2, 0);
  const kardes = figurler[2];
  if (kardes) {
    kardes.kemik.kolSol.rotation.x = -1.6;
    kardes.kemik.bas.rotation.set(0.35, 0.6, 0);
  }
  engeller.push(
    { tur: "kutu", x: MASA.x, z: MASA.z, en: MASA.en + 1.9, boy: MASA.derin },
    { tur: "daire", x: MASA.x - 0.1, z: MASA.z - 1.1, r: 0.4 },
    { tur: "daire", x: MASA.x + 0.1, z: MASA.z + 1.15, r: 0.35 },
  );

  // Havada kalan bardak: eğik, çayı dökülürken donmuş
  const bardak = new THREE.Group();
  const cam = new THREE.MeshToonMaterial({ color: "#ffe9dc", transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const profil = [[0, 0], [0.09, 0], [0.105, 0.05], [0.065, 0.14], [0.075, 0.2], [0.11, 0.27]].map(([a, b]) => new THREE.Vector2(a, b));
  bardak.add(new THREE.Mesh(new THREE.LatheGeometry(profil, 18), cam));
  bardak.add(parca(new THREE.CylinderGeometry(0.07, 0.085, 0.16, 14), "#c4351f", 0, 0.09));
  const damlalar = new THREE.Group();
  damlalar.name = "damlalar";
  [[0.05, 0.34, 0.045], [0.12, 0.42, 0.035], [0.06, 0.48, 0.05], [0.16, 0.53, 0.028], [0.1, 0.6, 0.022]].forEach(([a, b, c]) => damlalar.add(parca(new THREE.SphereGeometry(c, 10, 8), "#c4351f", a, b)));
  bardak.add(damlalar);
  bardak.position.set(MASA.x + 2.25, 0.7, MASA.z + 0.8);
  bardak.rotation.set(0.5, 0, -0.75);
  bardak.scale.setScalar(1.5);
  kok.add(bardak);

  // Soba
  const soba = new THREE.Vector3(3.7, 0, -1.9);
  y.kutu(RENK.koyu, 1.1, 1.05, 0.9, { p: [soba.x, 0.75, soba.z] });
  y.kutu("#2a0a14", 1.3, 0.1, 1.05, { p: [soba.x, 1.32, soba.z] });
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) y.kutu(RENK.altin, 0.1, 0.24, 0.1, { p: [soba.x + a * 0.42, 0.12, soba.z + b * 0.32] });
  y.ekle(new THREE.CylinderGeometry(0.13, 0.13, 1.6, 12), "#2a0a14", { p: [soba.x, 2.1, soba.z - 0.2] });
  const agiz = parca(new THREE.PlaneGeometry(0.66, 0.5), new THREE.MeshBasicMaterial({ color: "#ff6a2a" }), soba.x, 0.75, soba.z + 0.46);
  agiz.castShadow = false;
  kok.add(agiz);
  engeller.push({ tur: "kutu", x: soba.x, z: soba.z, en: 1.3, boy: 1 });
  const kor = parca(new THREE.IcosahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: "#ffb03a" }), soba.x, 0.6, soba.z + 0.55);
  kor.castShadow = false;
  kok.add(kor);

  // Köşede küçük çam ve paketler
  const camAgaci: [number, number] = [-4, -2.5];
  for (let i = 0; i < 4; i++) y.ekle(new THREE.ConeGeometry(0.75 - i * 0.16, 0.75, 10), RENK.cam, { p: [camAgaci[0], 0.6 + i * 0.42, camAgaci[1]] });
  y.kutu("#5b2320", 0.2, 0.3, 0.2, { p: [camAgaci[0], 0.15, camAgaci[1]] });
  y.kutu(RENK.kirmizi, 0.5, 0.38, 0.5, { p: [-3.35, 0.19, -2.0], r: [0, 0.4, 0] });
  y.kutu(RENK.kar, 0.52, 0.4, 0.1, { p: [-3.35, 0.19, -2.0], r: [0, 0.4, 0] });
  y.kutu(RENK.altin, 0.36, 0.28, 0.36, { p: [-4.1, 0.14, -1.55], r: [0, -0.3, 0] });
  engeller.push({ tur: "daire", x: camAgaci[0] + 0.2, z: camAgaci[1] + 0.3, r: 1.05 });

  // Raf ve cam süsler
  y.kutu("#5b2320", 1.9, 0.08, 0.4, { p: [2.9, 1.95, -3.35] });
  [RENK.kirmizi, RENK.altin, "#4fc3a1"].forEach((renk, i) => {
    const n = camNar(0.15, renk);
    n.position.set(2.35 + i * 0.5, 2.14, -3.35);
    kok.add(n);
  });

  // Balkon, makinist ve kapıda bekleyen vagon
  y.kutu(RENK.kar, 6, 0.2, 2, { p: [0, -0.1, -4.7] });
  const vagon = vagonKur("cay");
  vagon.rotation.y = -Math.PI / 2;
  vagon.position.set(0, -0.35, -7.1);
  kok.add(vagon);
  const gok = parca(new THREE.PlaneGeometry(40, 24), new THREE.MeshBasicMaterial({ color: RENK.gece }), 0, 2, -14);
  gok.castShadow = gok.receiveShadow = false;
  kok.add(gok);
  const makinist = figurKur(makinistGorunus);
  makinist.kok.position.set(0.45, 0, -4.7);
  makinist.kok.rotation.y = -0.12;
  kok.add(makinist.kok);

  const kanatlar = [-1, 1].map((s) => {
    const k = new THREE.Group();
    k.position.set(s * 1.08, 0, -3.6);
    const c = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.4), new THREE.MeshBasicMaterial({ color: "#ffd9b8", transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    c.position.set(-s * 0.53, 1.28, 0);
    k.add(c);
    for (const x of [0.03, 1.02]) k.add(parca(new THREE.BoxGeometry(0.08, 2.5, 0.08), RENK.kar, -s * x, 1.28));
    for (const yy of [0.08, 0.9, 1.7, 2.48]) k.add(parca(new THREE.BoxGeometry(1.05, 0.07, 0.07), RENK.kar, -s * 0.53, yy));
    kok.add(k);
    return { k, s };
  });

  kok.add(y.ag());

  // Işıklar
  const ampul = new Isiltilar(15);
  ampul.koy(0, { x: MASA.x, y: 2.75, z: MASA.z }, "#ffc27a", 1.5);
  ampul.koy(1, { x: soba.x, y: 0.7, z: soba.z + 0.6 }, "#ff6a2a", 1.8);
  ampul.koy(2, { x: MASA.x - 0.8, y: MASA.y + 0.36, z: MASA.z - 0.1 }, "#ffd98a", 0.45);
  ampul.koy(3, { x: MASA.x + 0.85, y: MASA.y + 0.36, z: MASA.z - 0.1 }, "#ffd98a", 0.45);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.4;
    const h = i / 10;
    ampul.koy(4 + i, { x: camAgaci[0] + Math.cos(a) * 0.62 * (1 - h * 0.8), y: 0.45 + h * 1.6, z: camAgaci[1] + Math.abs(Math.sin(a)) * 0.62 * (1 - h * 0.8) }, [RENK.kirmizi, RENK.altin, "#4fc3a1"][i % 3], 0.32);
  }
  // Bardağın üstündeki ışık: göz oraya gitsin
  ampul.koy(14, { x: bardak.position.x + 0.1, y: bardak.position.y + 0.25, z: bardak.position.z }, "#7a4a30", 1.5);
  kok.add(ampul.nesne, parca(new THREE.CylinderGeometry(0.01, 0.01, 1.8), RENK.koyu, MASA.x, 3.7, MASA.z));
  kok.add(new THREE.HemisphereLight("#ffe2dc", "#5a2c4a", 1.0));
  const lamba = new THREE.PointLight("#ffd2a0", 13, 14, 1.3);
  lamba.position.set(MASA.x + 0.3, 2.7, MASA.z + 0.5);
  lamba.castShadow = true;
  lamba.shadow.mapSize.set(1024, 1024);
  lamba.shadow.normalBias = 0.03;
  const korIsigi = new THREE.PointLight("#ff7a3a", 5, 4.5, 1.6);
  korIsigi.position.set(soba.x, 0.8, soba.z + 1);
  const trenIsigi = new THREE.PointLight("#ffd9a0", 4, 6, 1.4);
  trenIsigi.position.set(0, 2.6, -4.6);
  kok.add(lamba, korIsigi, trenIsigi);

  return {
    kok, engeller, bardak, kor, makinist, isiltilar: ampul,
    alan: { x0: -4.9, x1: 4.9, z0: -3.4, z1: 3.3 },
    giris: new THREE.Vector3(3.1, 0, 2.4),
    yerler: {
      bardak: new THREE.Vector3(bardak.position.x, 0, bardak.position.z + 0.3),
      soba: new THREE.Vector3(soba.x, 0, soba.z + 0.9),
      balkon: new THREE.Vector3(0, 0, -3.1),
    },
    bardakMasada: new THREE.Vector3(MASA.x + 1.2, MASA.y, MASA.z + 0.42),
    kapi(p) {
      for (const { k, s } of kanatlar) k.rotation.y = s * p * 1.6;
    },
  };
}
