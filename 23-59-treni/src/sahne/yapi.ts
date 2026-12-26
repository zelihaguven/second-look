import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const RENK = {
  gece: "#5a1226",
  koyu: "#340915",
  cam: "#1f5c4a",
  kirmizi: "#e5383b",
  altin: "#ffc44d",
  kar: "#fdf4ea",
} as const;

// Üç tonlu gölge: boyanmış his, düz geçiş yok.
const tonlar = new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.RedFormat);
tonlar.needsUpdate = true;

const boyalar = new Map<string, THREE.MeshToonMaterial>();
export function boya(renk: string): THREE.MeshToonMaterial {
  let m = boyalar.get(renk);
  if (!m) boyalar.set(renk, (m = new THREE.MeshToonMaterial({ color: renk, gradientMap: tonlar })));
  return m;
}

export const kopyaBoya = (): THREE.MeshToonMaterial =>
  new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: tonlar });

export function parca(
  geo: THREE.BufferGeometry,
  malzeme: THREE.Material | string,
  x = 0,
  y = 0,
  z = 0,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, typeof malzeme === "string" ? boya(malzeme) : malzeme);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

type Yerlesim = { p: [number, number, number]; r?: [number, number, number]; s?: [number, number, number] };

/** Duran parçaları köşe rengiyle tek ağda toplar: bütün sokak birkaç çizim çağrısı eder. */
export class Yigin {
  private parcalar: THREE.BufferGeometry[] = [];

  ekle(geo: THREE.BufferGeometry, renk: string, { p, r = [0, 0, 0], s = [1, 1, 1] }: Yerlesim, ust?: THREE.Matrix4): this {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute("uv");
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
      new THREE.Vector3(...s),
    );
    if (ust) m.premultiply(ust);
    g.applyMatrix4(m);
    const c = new THREE.Color(renk);
    const adet = g.getAttribute("position").count;
    const renkler = new Float32Array(adet * 3);
    for (let i = 0; i < adet; i++) c.toArray(renkler, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(renkler, 3));
    this.parcalar.push(g);
    return this;
  }

  kutu(renk: string, en: number, boy: number, derin: number, y: Yerlesim, ust?: THREE.Matrix4): this {
    return this.ekle(new THREE.BoxGeometry(en, boy, derin), renk, y, ust);
  }

  ag(malzeme: THREE.Material = kopyaBoya()): THREE.Mesh {
    const m = new THREE.Mesh(mergeGeometries(this.parcalar), malzeme);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

/** Parlayan noktalar: ampuller, fenerler. Tek çizim çağrısı, bloom gerekmez. */
export class Isiltilar {
  readonly nesne: THREE.Points;
  readonly konum: THREE.BufferAttribute;
  readonly renk: THREE.BufferAttribute;
  readonly boyut: THREE.BufferAttribute;
  readonly guc = { value: 1 };
  static readonly olcek = { value: 600 };

  constructor(readonly adet: number) {
    const g = new THREE.BufferGeometry();
    this.konum = new THREE.BufferAttribute(new Float32Array(adet * 3), 3);
    this.renk = new THREE.BufferAttribute(new Float32Array(adet * 3), 3);
    this.boyut = new THREE.BufferAttribute(new Float32Array(adet), 1);
    g.setAttribute("position", this.konum);
    g.setAttribute("color", this.renk);
    g.setAttribute("boyut", this.boyut);
    const m = new THREE.ShaderMaterial({
      uniforms: { guc: this.guc, olcek: Isiltilar.olcek },
      vertexShader: `
        attribute float boyut; attribute vec3 color; uniform float olcek; varying vec3 vRenk;
        void main() {
          vRenk = color;
          vec4 p = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = boyut <= 0.0 ? 0.0 : max(2.0, boyut * olcek / -p.z);
          gl_Position = boyut <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * p;
        }`,
      fragmentShader: `
        uniform float guc; varying vec3 vRenk;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          float hale = pow(max(0.0, 1.0 - d), 2.5) * 0.65;
          float cekirdek = smoothstep(0.3, 0.2, d);
          gl_FragColor = vec4(vRenk * hale * guc + mix(vRenk, vec3(1.0), 0.45) * cekirdek * guc, 1.0);
          #include <colorspace_fragment>
        }`,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    });
    this.nesne = new THREE.Points(g, m);
    this.nesne.frustumCulled = false;
  }

  /** Nokta boyunu ekran yüksekliğine bağlar. */
  static ekran(piksel: number, fov: number): void {
    Isiltilar.olcek.value = piksel / (2 * Math.tan((fov * Math.PI) / 360));
  }

  koy(i: number, p: THREE.Vector3Like, renk: string, boyut: number): void {
    this.konum.setXYZ(i, p.x, p.y, p.z);
    const c = new THREE.Color(renk);
    this.renk.setXYZ(i, c.r, c.g, c.b);
    this.boyut.setX(i, boyut);
  }
}

/** Kar: kameranın çevresinde tekrar eden hacim. `zaman` durunca taneler havada asılı kalır. */
export function karYagisi(adet: number, r: () => number): { nesne: THREE.Points; zaman: { value: number } } {
  const zaman = { value: 0 };
  const kutu = new THREE.Vector3(36, 24, 36);
  const g = new THREE.BufferGeometry();
  const konum = new Float32Array(adet * 3);
  const hiz = new Float32Array(adet);
  for (let i = 0; i < adet; i++) {
    konum.set([r() * kutu.x, r() * kutu.y, r() * kutu.z], i * 3);
    hiz[i] = 0.7 + r() * 0.9;
  }
  g.setAttribute("position", new THREE.BufferAttribute(konum, 3));
  g.setAttribute("hiz", new THREE.BufferAttribute(hiz, 1));
  const nesne = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      uniforms: { zaman, olcek: Isiltilar.olcek, kutu: { value: kutu }, renk: { value: new THREE.Color(RENK.kar) } },
      vertexShader: `
        attribute float hiz; uniform float zaman, olcek; uniform vec3 kutu; varying float vSolma;
        void main() {
          vec3 p = position;
          p.y -= zaman * hiz;
          p.x += sin(zaman * 0.6 * hiz + position.z) * 0.5;
          vec3 k = cameraPosition - kutu * 0.5;
          p = mod(p - k, kutu) + k;
          vec4 v = viewMatrix * vec4(p, 1.0);
          vSolma = smoothstep(18.0, 10.0, -v.z) * smoothstep(0.6, 2.0, -v.z);
          gl_PointSize = clamp(0.085 * hiz * olcek / -v.z, 1.5, 0.035 * olcek);
          gl_Position = projectionMatrix * v;
        }`,
      fragmentShader: `
        uniform vec3 renk; varying float vSolma;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(renk, smoothstep(1.0, 0.7, d) * 0.9 * vSolma);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
    }),
  );
  nesne.frustumCulled = false;
  return { nesne, zaman };
}
