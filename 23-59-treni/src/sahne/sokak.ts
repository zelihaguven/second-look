import * as THREE from "three";
import type { Alan, Engel } from "../kurallar/carpisma";
import type { Gorunus } from "../veri";
import { camNar, figurKur, type Figur } from "./karakter";
import { BALKON, hatKur, type Hat } from "./tren";
import { Isiltilar, parca, RENK, Yigin } from "./yapi";

export type Sokak = {
  kok: THREE.Group;
  engeller: Engel[];
  alan: Alan;
  hat: Hat;
  gokIsigi: THREE.HemisphereLight;
  ay: THREE.DirectionalLight;
  camlar: THREE.MeshBasicMaterial;
  teller: THREE.Object3D;
  yerler: { mangal: THREE.Vector3; kartopu: THREE.Vector3; kapi: THREE.Vector3; saat: THREE.Vector3 };
  /** Saatin akrep ve yelkovanı, dakika cinsinden. */
  saatKur(dakika: number): void;
  /** Kartopu havada, çocuk zıplarken: saat bu anda durur. */
  donmaAni(): void;
  /** `dt` sokağın kendi zamanı: saat durunca 0 gelir. */
  oynat(dt: number): void;
};

/** Kahraman bu çizgiyi geçince saat durur. */
export const SAAT_CIZGISI = -30;

const DUVAR = ["#a8453a", "#c97b4a", "#7a2742", "#d8a05c", "#2f6a5b", "#9c5a6e", "#b7543f"];
const komsu = (ana: string, vurgu: string, boy: number, ek: Partial<Gorunus> = {}): Gorunus => ({
  govde: "koni", boy, en: 1, ana, vurgu, ten: "#d9a07a", sacRengi: "#2a1512", sac: "kisa", baslik: "bere", esya: "yok", ...ek,
});

function gokyuzu(r: () => number): THREE.Group {
  const g = new THREE.Group();
  const kubbe = new THREE.Mesh(
    new THREE.SphereGeometry(320, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { alt: { value: new THREE.Color("#a8364a") }, orta: { value: new THREE.Color(RENK.gece) }, ust: { value: new THREE.Color(RENK.koyu) } },
      vertexShader: "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 alt, orta, ust; varying float h;
        void main(){ vec3 c = mix(alt, orta, smoothstep(-0.02, 0.2, h)); c = mix(c, ust, smoothstep(0.18, 0.65, h)); gl_FragColor = vec4(c,1.0);
        #include <colorspace_fragment>
        }`,
    }),
  );
  g.add(kubbe);
  const yildiz = new Isiltilar(160);
  for (let i = 0; i < 160; i++) {
    const a = r() * Math.PI * 2;
    const y = 0.2 + r() * 0.75;
    const p = new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)).multiplyScalar(300);
    yildiz.koy(i, p, RENK.kar, 1.2 + r() * 2.2);
  }
  g.add(yildiz.nesne);
  return g;
}

function dagVeCam(): THREE.Group {
  const g = new THREE.Group();
  const yer = new THREE.Vector3(-36, 0, -190);
  const tepe = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.MeshBasicMaterial({ color: "#7d2138", fog: false }));
  tepe.position.set(yer.x, -72, yer.z);
  tepe.scale.set(1.6, 1, 0.8);
  g.add(tepe);
  // Uzaktaki çam sise karışmasın diye ışıksız, iki tonlu
  const y = new Yigin();
  for (let i = 0; i < 6; i++) {
    const r = 21 - i * 3.3;
    const h = 20 - i * 1.4;
    const yy = 26 + i * 10.5;
    y.ekle(new THREE.ConeGeometry(r, h, 9), i % 2 ? "#1b5042" : RENK.cam, { p: [yer.x, yy, yer.z], r: [0, i * 0.4, 0] });
    y.ekle(new THREE.ConeGeometry(r * 0.5, h * 0.5, 9), "#d9b9b4", { p: [yer.x, yy + h * 0.27, yer.z], r: [0, i * 0.4, 0] });
  }
  const m = y.ag(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  m.castShadow = m.receiveShadow = false;
  g.add(m);
  // Sönük cam nar
  const nar = camNar(5, new THREE.MeshBasicMaterial({ color: "#8f5560", fog: false }));
  nar.position.set(yer.x, 87, yer.z);
  g.add(nar);
  return g;
}

export function sokakKur(r: () => number): Sokak {
  const kok = new THREE.Group();
  kok.add(gokyuzu(r), dagVeCam());

  const y = new Yigin();
  const cam = new Yigin();
  const sec = <T,>(d: readonly T[]): T => d[Math.floor(r() * d.length)];
  const camEkle = (yerel: THREE.Matrix4, x: number, yy: number, z: number, en: number, boy: number, renk = sec(["#ffc96b", "#ffb052", "#ffe0a3"])): void => {
    cam.ekle(new THREE.PlaneGeometry(en, boy), renk, { p: [x, yy, z] }, yerel);
    y.kutu("#6b2433", 0.07, boy, 0.05, { p: [x, yy, z + 0.01] }, yerel);
    y.kutu("#6b2433", en, 0.07, 0.05, { p: [x, yy + boy * 0.18, z + 0.01] }, yerel);
  };

  // Yer
  y.kutu("#e9d3cf", 200, 1, 200, { p: [0, -0.5, -40] });
  y.kutu("#cfa9ab", 6.4, 0.04, 74, { p: [0, 0.0, -24] });
  y.ekle(new THREE.CylinderGeometry(8.5, 8.5, 0.05, 32), "#cfa9ab", { p: [0, 0.005, -45] });
  for (const yan of [-1, 1]) y.kutu("#f7e6df", 2.6, 0.22, 74, { p: [yan * 5.3, 0.02, -24] });

  // Evler. Yerel eksen: +z sokağa bakar.
  const ev = (x: number, z: number, aci: number, en: number, kat: number, renk: string): void => {
    const u = new THREE.Matrix4().makeRotationY(aci).setPosition(x, 0, z);
    const katBoy = 2.75;
    const boy = kat * katBoy;
    y.kutu(renk, en, boy, 6, { p: [0, boy / 2, -3] }, u);
    y.kutu(RENK.koyu, en + 0.1, 0.5, 6.1, { p: [0, 0.25, -3] }, u);
    // Kapı
    const kx = (r() < 0.5 ? -1 : 1) * en * 0.27;
    y.kutu(sec([RENK.cam, RENK.koyu, "#7a2742"]), 1.15, 2.1, 0.16, { p: [kx, 1.05, 0.04] }, u);
    y.kutu(RENK.kar, 1.7, 0.16, 0.8, { p: [kx, 2.4, 0.3] }, u);
    camEkle(u, -kx, 1.55, 0.03, 1.5, 1.2);
    // Üst katlar: cumbalı
    for (let k = 1; k < kat; k++) {
      const yy = k * katBoy;
      if (k === 1 || r() < 0.4) {
        y.kutu(renk, en * 0.5, katBoy * 0.94, 1.1, { p: [0, yy + katBoy / 2, 0.45] }, u);
        y.kutu(RENK.kar, en * 0.54, 0.16, 1.25, { p: [0, yy + katBoy * 0.99, 0.48] }, u);
        for (const s of [-1, 1]) camEkle(u, s * en * 0.115, yy + 1.4, 1.02, en * 0.17, 1.45);
        for (const s of [-1, 1]) camEkle(u, s * en * 0.375, yy + 1.4, 0.02, 0.75, 1.3);
      } else {
        for (const s of [-1, 0, 1]) {
          if (r() < 0.85) camEkle(u, s * en * 0.3, yy + 1.4, 0.02, 0.85, 1.3);
          y.kutu(RENK.kar, 1.1, 0.12, 0.3, { p: [s * en * 0.3, yy + 0.68, 0.1] }, u);
        }
      }
    }
    // Karlı kırma çatı ve baca
    const cati = new THREE.CylinderGeometry(0.28, 0.72, 1.7, 4, 1).rotateY(Math.PI / 4);
    y.ekle(cati, RENK.kar, { p: [0, boy + 0.85, -3], s: [en + 0.7, 1, 6.7] }, u);
    y.kutu("#7a2742", 0.7, 1.6, 0.7, { p: [en * 0.25, boy + 1.5, -3.4] }, u);
    y.kutu(RENK.kar, 0.85, 0.22, 0.85, { p: [en * 0.25, boy + 2.35, -3.4] }, u);
  };
  for (const yan of [-1, 1]) {
    let onceki = "";
    for (let z = 12; z > -52; ) {
      const en = 5.4 + r() * 2;
      let renk = sec(DUVAR);
      while (renk === onceki) renk = sec(DUVAR);
      onceki = renk;
      // Hattın alçaldığı yerde evler iki katlı
      ev(yan * (6.7 + r() * 0.3), z - en / 2, (-yan * Math.PI) / 2, en, z > -28 && r() < 0.6 ? 3 : 2, renk);
      z -= en + 0.25;
    }
  }
  // Arka sıra: sokağın ardı boş görünmesin
  for (let x = -46; x <= 46; x += 7.5) if (Math.abs(x) > 9) ev(x, -66 - r() * 6, 0, 6.6, 2, sec(DUVAR));

  // Kahramanın evi: sokağın sonunda, çatı katı ve balkonuyla
  const evim = new THREE.Matrix4().setPosition(0, 0, -60);
  y.kutu("#8e2f45", 11, 10.3, 8, { p: [0, 5.15, -4] }, evim);
  y.kutu(RENK.koyu, 11.1, 0.6, 8.1, { p: [0, 0.3, -4] }, evim);
  for (const yy of [3.4, 6.8]) y.kutu(RENK.kar, 11.3, 0.18, 8.3, { p: [0, yy, -4] }, evim);
  for (const yy of [4.9, 8.3]) for (const x of [-3.7, 0, 3.7]) {
    camEkle(evim, x, yy, 0.03, 1.6, 1.7);
    y.kutu(RENK.kar, 1.9, 0.14, 0.4, { p: [x, yy - 0.95, 0.12] }, evim);
  }
  for (const x of [-3.7, 3.7]) camEkle(evim, x, 1.8, 0.03, 1.7, 1.5);
  // Çatı katı: beşik çatı, ortada balkon kapısı
  const alin = new THREE.Shape([new THREE.Vector2(-5.5, 0), new THREE.Vector2(5.5, 0), new THREE.Vector2(0, 6)]);
  y.ekle(new THREE.ExtrudeGeometry(alin, { depth: 8, bevelEnabled: false }), "#a8453a", { p: [0, 10.3, -8] }, evim);
  for (const s of [-1, 1]) y.kutu(RENK.kar, 8.9, 0.45, 8.9, { p: [s * 2.95, 13.45, -4], r: [0, 0, -s * Math.atan2(6, 5.5)] }, evim);
  camEkle(evim, 0, BALKON.y + 1.25, 0.05, 1.7, 2.4, "#ffe0a3");
  y.kutu(RENK.kar, 0.12, 2.4, 0.1, { p: [0, BALKON.y + 1.25, 0.08] }, evim);
  y.kutu(RENK.kar, 6, 0.22, 2, { p: [0, BALKON.y - 0.11, 1] }, evim);
  for (const x of [-3, -2.4, -1.8, 1.8, 2.4, 3]) y.kutu(RENK.koyu, 0.09, 0.9, 0.09, { p: [x, BALKON.y + 0.45, 1.9] }, evim);
  for (const x of [-2.4, 2.4]) y.kutu(RENK.koyu, 1.3, 0.1, 0.12, { p: [x, BALKON.y + 0.92, 1.9] }, evim);
  // Sokak kapısı
  y.kutu(RENK.kar, 2.3, 3, 0.2, { p: [0, 1.5, 0.05] }, evim);
  y.kutu(RENK.cam, 1.7, 2.6, 0.2, { p: [0, 1.3, 0.12] }, evim);
  y.ekle(new THREE.TorusGeometry(0.42, 0.13, 8, 18), RENK.kirmizi, { p: [0, 1.75, 0.27] }, evim);
  y.kutu(RENK.kar, 3, 0.2, 1.4, { p: [0, 3.15, 0.6] }, evim);

  const engeller: Engel[] = [];
  const isilti: { p: THREE.Vector3; renk: string; boyut: number }[] = [];

  // Sokak lambaları
  for (const [x, z] of [[-3.9, 2], [3.9, -8], [-3.9, -19], [3.9, -30], [-6.4, -50], [6.4, -50]] as const) {
    y.ekle(new THREE.CylinderGeometry(0.07, 0.12, 3.6, 8), RENK.koyu, { p: [x, 1.8, z] });
    y.ekle(new THREE.ConeGeometry(0.42, 0.35, 8), RENK.kar, { p: [x, 3.98, z] });
    isilti.push({ p: new THREE.Vector3(x, 3.65, z), renk: "#ffb65c", boyut: 3.2 });
    engeller.push({ tur: "daire", x, z, r: 0.2 });
  }
  for (const [x, z] of [[3.9, -8], [-3.9, -19], [0, -50]] as const) {
    const l = new THREE.PointLight("#ffb065", 24, 17, 1.5);
    l.position.set(x * 0.8, 3.6, z);
    kok.add(l);
  }

  // Meydan saati
  const saatYeri = new THREE.Vector3(-3.6, 5, -41);
  y.ekle(new THREE.CylinderGeometry(0.16, 0.32, 4.4, 10), RENK.koyu, { p: [saatYeri.x, 2.2, saatYeri.z] });
  y.ekle(new THREE.CylinderGeometry(0.7, 0.85, 0.4, 12), RENK.koyu, { p: [saatYeri.x, 0.2, saatYeri.z] });
  engeller.push({ tur: "daire", x: saatYeri.x, z: saatYeri.z, r: 0.9 });
  const saat = new THREE.Group();
  saat.position.copy(saatYeri);
  saat.add(parca(new THREE.CylinderGeometry(1.25, 1.25, 0.5, 28).rotateX(Math.PI / 2), RENK.cam));
  saat.add(parca(new THREE.TorusGeometry(1.2, 0.13, 8, 32), RENK.altin, 0, 0, 0.26));
  const kadran = parca(new THREE.CircleGeometry(1.1, 32), new THREE.MeshBasicMaterial({ color: "#fff0d2" }), 0, 0, 0.27);
  kadran.castShadow = false;
  saat.add(kadran, parca(new THREE.SphereGeometry(0.3, 12, 10), RENK.kar, 0, 1.3));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const c = parca(new THREE.BoxGeometry(0.07, i % 3 ? 0.13 : 0.24, 0.02), RENK.gece, Math.sin(a) * 0.9, Math.cos(a) * 0.9, 0.29);
    c.rotation.z = -a;
    saat.add(c);
  }
  const ibre = (boy: number, en: number, renk: string): THREE.Group => {
    const g = new THREE.Group();
    g.position.z = 0.32;
    g.add(parca(new THREE.BoxGeometry(en, boy, 0.03), renk, 0, boy / 2 - 0.06));
    saat.add(g);
    return g;
  };
  const akrep = ibre(0.6, 0.12, RENK.gece);
  const yelkovan = ibre(0.92, 0.08, RENK.kirmizi);
  kok.add(saat);
  isilti.push({ p: saatYeri.clone().add(new THREE.Vector3(0, 0, 0.6)), renk: "#ff9f5c", boyut: 3.4 });

  // Kestane mangalı
  const mangal = new THREE.Vector3(3.3, 0, -14);
  y.ekle(new THREE.CylinderGeometry(0.62, 0.45, 0.85, 14), "#b3261e", { p: [mangal.x, 0.62, mangal.z] });
  y.ekle(new THREE.CylinderGeometry(0.68, 0.68, 0.07, 14), RENK.altin, { p: [mangal.x, 1.06, mangal.z] });
  for (let i = 0; i < 9; i++) {
    y.ekle(new THREE.SphereGeometry(0.1, 8, 6), "#4a1c12", { p: [mangal.x + Math.cos(i * 2.4) * 0.07 * i * 0.8, 1.13, mangal.z + Math.sin(i * 2.4) * 0.07 * i * 0.8] });
  }
  engeller.push({ tur: "daire", x: mangal.x, z: mangal.z, r: 0.7 });
  isilti.push({ p: mangal.clone().setY(1.0), renk: "#ff5a2c", boyut: 2.2 });

  // Kardan adam
  for (const [yy, rr] of [[0.5, 0.62], [1.35, 0.44], [1.95, 0.3]]) y.ekle(new THREE.SphereGeometry(rr, 16, 12), RENK.kar, { p: [-3.4, yy, -8] });
  y.ekle(new THREE.ConeGeometry(0.07, 0.4, 8), "#e2762f", { p: [-3.4, 1.97, -7.55], r: [Math.PI / 2, 0, 0] });
  y.ekle(new THREE.TorusGeometry(0.34, 0.1, 8, 16), RENK.kirmizi, { p: [-3.4, 1.68, -8], r: [Math.PI / 2, 0, 0] });
  for (const x of [-0.11, 0.11]) y.ekle(new THREE.SphereGeometry(0.04, 6, 6), RENK.koyu, { p: [-3.4 + x, 2.04, -7.73] });
  engeller.push({ tur: "daire", x: -3.4, z: -8, r: 0.65 });

  // Komşular
  const komsular: { f: Figur; oyna(t: number): void }[] = [];
  const komsuEkle = (g: Gorunus, x: number, z: number, aci: number, oyna: (f: Figur, t: number) => void): Figur => {
    const f = figurKur(g);
    f.kok.position.set(x, 0, z);
    f.kok.rotation.y = aci;
    kok.add(f.kok);
    engeller.push({ tur: "daire", x, z, r: 0.35 });
    komsular.push({ f, oyna: (t) => oyna(f, t) });
    return f;
  };
  komsuEkle(komsu("#5b3a2a", RENK.kar, 1.72, { govde: "kare", baslik: "kasket", vurgu: "#d9c7b2" }), 4.35, -14, -Math.PI / 2, (f, t) => {
    f.kemik.kolSag.rotation.x = -0.9 + Math.sin(t * 3) * 0.25;
  });
  komsuEkle(komsu("#2b7a8c", RENK.altin, 1.12), -2.6, -36.4, 1.35, (f, t) => {
    f.kemik.kolSag.rotation.x = -2.6 + Math.sin(t * 2.2) * 0.5;
    f.kemik.kolSol.rotation.x = -0.5;
  });
  // Zıplayan çocuk: saat durunca havada kalır
  komsuEkle(komsu("#8e3b76", RENK.kar, 1.05), 2.7, -36, -1.4, (f, t) => {
    f.kok.position.y = Math.abs(Math.sin(t * 2.6)) * 0.6;
    f.kemik.kolSag.rotation.x = f.kemik.kolSol.rotation.x = -2.5;
    f.kemik.bacakSol.rotation.x = 0.6 * Math.abs(Math.sin(t * 2.6));
    f.kemik.bacakSag.rotation.x = -f.kemik.bacakSol.rotation.x;
  });
  komsuEkle(komsu(RENK.cam, RENK.kirmizi, 1.66, { baslik: "yok", sac: "topuz", sacRengi: "#d9cfd2" }), 4.7, -47, -0.5, (f, t) => {
    f.kemik.kolSol.rotation.z = 2.5 + Math.sin(t * 5) * 0.3;
  });
  komsuEkle(komsu("#c8742c", RENK.kar, 1.76, { govde: "uzun", baslik: "kasket" }), 5.5, -46.4, -0.7, (f, t) => {
    f.kemik.bas.rotation.y = Math.sin(t) * 0.4;
  });

  const kartopu = parca(new THREE.SphereGeometry(0.15, 12, 10), RENK.kar);
  kok.add(kartopu);
  const kartopuYeri = new THREE.Vector3(0.6, 0, -36.15);

  // Ampul telleri: sokağın bir yanından öbürüne
  const teller = new THREE.Group();
  const telAmpulleri: THREE.Vector3[] = [];
  const telMalzemesi = new THREE.LineBasicMaterial({ color: RENK.koyu });
  for (let i = 0; i < 12; i++) {
    const z0 = 4 - i * 4.6;
    const z1 = z0 - (i % 2 ? 2.4 : -1.4);
    const noktalar = Array.from({ length: 21 }, (_, j) => {
      const t = j / 20;
      return new THREE.Vector3(-6.8 + t * 13.6, 5.9 - Math.sin(t * Math.PI) * 1.05, z0 + (z1 - z0) * t);
    });
    teller.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(noktalar), telMalzemesi));
    telAmpulleri.push(...noktalar.slice(1, -1).map((p) => p.clone().setY(p.y - 0.1)));
  }
  kok.add(teller);
  const hat = hatKur(telAmpulleri);
  kok.add(hat.grup);

  const fenerler = new Isiltilar(isilti.length);
  isilti.forEach((f, i) => fenerler.koy(i, f.p, f.renk, f.boyut));
  kok.add(fenerler.nesne);

  const camlar = new THREE.MeshBasicMaterial({ vertexColors: true });
  const camAgi = cam.ag(camlar);
  camAgi.castShadow = false;
  kok.add(y.ag(), camAgi);

  const gokIsigi = new THREE.HemisphereLight("#f3c3cf", "#64203a", 0.95);
  const ay = new THREE.DirectionalLight("#ffdcd6", 1.05);
  ay.castShadow = true;
  ay.shadow.mapSize.set(2048, 2048);
  Object.assign(ay.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  ay.shadow.normalBias = 0.04;
  kok.add(gokIsigi, ay, ay.target);

  let zaman = 0;
  const oynat = (dt: number): void => {
    zaman += dt;
    for (const k of komsular) k.oyna(zaman);
    const t = (zaman * 0.7) % 1;
    kartopu.position.set(-2 + t * 4.2, 1 + Math.sin(t * Math.PI) * 1.1, -36.4 + t * 0.4);
  };
  return {
    kok, engeller, hat, gokIsigi, ay, camlar, teller,
    alan: { x0: -6.2, x1: 6.2, z0: -59.6, z1: 9 },
    yerler: { mangal, kartopu: kartopuYeri, kapi: new THREE.Vector3(0, 0, -59.6), saat: saatYeri },
    saatKur(dakika) {
      yelkovan.rotation.z = -(dakika / 60) * Math.PI * 2;
      akrep.rotation.z = -(dakika / 720) * Math.PI * 2;
    },
    donmaAni() {
      zaman = 6.6;
      oynat(0);
    },
    oynat,
  };
}
