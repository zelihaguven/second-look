// karakterler.json'daki herkesi önden, yandan ve arkadan gösterir. En sağdaki küp Blender'dan gelir.
import "@fontsource-variable/bricolage-grotesque/wght.css";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { figurKur } from "./sahne/karakter";
import { parca, RENK } from "./sahne/yapi";
import { karakterler } from "./veri";

const ARA = 1.7;
const SIRA = 2.35;
const ACILAR = [0, Math.PI / 2, Math.PI];

const cizer = new THREE.WebGLRenderer({ antialias: true });
cizer.setPixelRatio(Math.min(2, devicePixelRatio));
document.body.prepend(cizer.domElement);

const sahne = new THREE.Scene();
sahne.background = new THREE.Color(RENK.gece);
sahne.add(new THREE.HemisphereLight("#ffe9dc", "#6b2438", 1.9));
const gunes = new THREE.DirectionalLight("#fff2e2", 2.2);
gunes.position.set(3, 6, 8);
sahne.add(gunes);

const herkes = Object.values(karakterler);
const sutun = herkes.length + 1;
const x = (i: number): number => (i - (sutun - 1) / 2) * ARA;
herkes.forEach((k, i) =>
  ACILAR.forEach((aci, j) => {
    const f = figurKur(k.gorunus);
    f.kok.position.set(x(i), -j * SIRA, 0);
    f.kok.rotation.y = aci;
    sahne.add(f.kok);
  }),
);
ACILAR.forEach((_, j) => sahne.add(parca(new THREE.BoxGeometry(sutun * ARA, 0.06, 1.4), RENK.koyu, 0, -j * SIRA - 0.03)));

const kup = (await new GLTFLoader().loadAsync("./modeller/kup.glb")).scene;
kup.position.set(x(sutun - 1), 0.75, 0);
sahne.add(kup);

document.getElementById("adlar")!.append(
  ...[...herkes.map((k) => k.ad), "Blender küpü"].map((ad) => Object.assign(document.createElement("span"), { textContent: ad })),
);

const kamera = new THREE.OrthographicCamera();
const boyutla = (): void => {
  const oran = innerWidth / innerHeight;
  const yari = Math.max((SIRA * 3) / 2 + 0.35, (sutun * ARA) / 2 / oran);
  Object.assign(kamera, { left: -yari * oran, right: yari * oran, top: yari, bottom: -yari, near: 0.1, far: 50 });
  kamera.updateProjectionMatrix();
  cizer.setSize(innerWidth, innerHeight);
};
kamera.position.set(0, 2.1 - (SIRA * 3) / 2 + 0.05, 20);
addEventListener("resize", boyutla);
boyutla();
cizer.setAnimationLoop((t) => {
  kup.rotation.set(0.4, t / 900, 0);
  cizer.render(sahne, kamera);
});
