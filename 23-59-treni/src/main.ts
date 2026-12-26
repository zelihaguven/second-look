import "./arayuz.css";
import * as THREE from "three";
import { arayuzKur } from "./arayuz";
import { girdiKur } from "./girdi";
import { yerlestir, type Alan, type Engel } from "./kurallar/carpisma";
import { hizCarpani, type Durum } from "./kurallar/durum";
import { rastgele } from "./kurallar/rastgele";
import { yerelOda } from "./oda";
import { evKur } from "./sahne/ev";
import { figurKur } from "./sahne/karakter";
import { SAAT_CIZGISI, sokakKur } from "./sahne/sokak";
import { Isiltilar, karYagisi, RENK } from "./sahne/yapi";
import { ayarlar, kararlar, karakterler, metinler as M } from "./veri";

const KURALLAR = { ayarlar, karakterler, kararlar };
const KARAR = "donmus-sofra";
const YARICAP = 0.34;
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** gez: oyuncu yürür. sahne: kamera ve olaylar bizde. */
type Mod = "baslik" | "gez" | "sahne";
type Satir = { kim?: string; metin: string };

const tuval = document.getElementById("tuval") as HTMLCanvasElement;
const cizer = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, powerPreference: "high-performance" });
cizer.shadowMap.enabled = true;
cizer.shadowMap.type = THREE.PCFShadowMap;
cizer.toneMapping = THREE.NeutralToneMapping;
const kamera = new THREE.PerspectiveCamera(45, 1, 0.1, 700);
const bakis = v3(0, 0, 0);

const HAREKET_ANAHTARI = "2359:hareketi-azalt";
let azalt = matchMedia("(prefers-reduced-motion: reduce)").matches;
try {
  azalt = JSON.parse(localStorage.getItem(HAREKET_ANAHTARI) ?? String(azalt)) === true;
} catch {
  // Depolama kapalıysa sistem ayarı geçerli kalır.
}

function sahneKur() {
  const sahne = new THREE.Scene();
  sahne.background = new THREE.Color(RENK.koyu);
  const sis = new THREE.Fog("#7a2036", 30, 190);
  const r = rastgele(ayarlar.tohum);
  const kisi = karakterler[ayarlar.kahraman];
  const sokak = sokakKur(r);
  // Ailesi yazılmamış kahraman, verideki ilk aileyle oturur.
  const aile = kisi.aile ?? Object.values(karakterler).find((k) => k.aile)?.aile ?? [];
  const ev = evKur(aile.map((a) => a.gorunus), karakterler.makinist.gorunus);
  const kahraman = figurKur(kisi.gorunus);
  const kar = karYagisi(2600, r);
  sokak.kok.add(kar.nesne);
  sahne.add(sokak.kok, ev.kok, kahraman.kok);
  ev.kok.visible = false;
  sahne.fog = sis;
  kahraman.kok.position.set(0, 0, 4);
  kahraman.kok.rotation.y = Math.PI;
  sokak.saatKur(23 * 60 + 58);
  sokak.oynat(0);
  return { sahne, sis, sokak, ev, kahraman, kar, kisi };
}

let S = sahneKur();
let mod: Mod = "baslik";
let duraklat = false;
let zamanHizi = 1;
let hatIsigi = false;
let gecen = 0;
let hedefAci = Math.PI;
let usumeSoylendi = false;

// --- Zaman: bütün geçişler oyun saatine bağlı, menü açılınca onlar da durur ---

type Gecis = { sure: number; t: number; fn(p: number): void; bitti(): void };
const gecisler = new Set<Gecis>();
let atlaniyor = false;
const gecis = (sure: number, fn: (p: number) => void = () => {}): Promise<void> =>
  new Promise((bitti) => {
    fn(0);
    gecisler.add({ sure, t: 0, fn, bitti });
  });
const yumusak = (p: number): number => p * p * (3 - 2 * p);
const karart = (a: number, b: number): Promise<void> => gecis(0.45, (p) => ui.karart(a + (b - a) * p));

/** Kamerayı bir yerden bir yere kaydırır. Hareket azaltılmışsa son kareye keser. */
const cekim = (sure: number, k0: THREE.Vector3, k1: THREE.Vector3, b0: THREE.Vector3, b1 = b0, her?: (p: number) => void): Promise<void> =>
  gecis(sure, (p) => {
    const e = azalt ? 1 : yumusak(p);
    kamera.position.lerpVectors(k0, k1, e);
    bakis.lerpVectors(b0, b1, e);
    her?.(p);
  });

// --- Oda ve arayüz ---

const odaKur = () =>
  yerelOda(KURALLAR, (yeni, eski) => {
    ui.isi(yeni.isi, ayarlar.isi.enCok);
    if (yeni.isi > eski.isi) ui.isiArtti(yeni.isi - eski.isi);
    if (yeni.isi === 0 && !usumeSoylendi) {
      usumeSoylendi = true;
      ui.altyazi(M.usume);
      void gecis(3).then(() => ui.altyazi(null));
    }
    if (yeni.adim !== eski.adim) gorevGoster(yeni);
  });
const gorevGoster = (d: Durum): void => ui.gorev(d.adim in M.gorev ? M.gorev[d.adim as keyof typeof M.gorev] : "");

const ui = arayuzKur(document.getElementById("arayuz")!, {
  basla: () => baslat(),
  tekrar: () => {
    ui.menu(false, azalt);
    duraklat = false;
    bastanKur();
    baslat();
  },
  menu: () => menuDegistir(),
  atla: () => (atlaniyor = true),
  eylem: () => eylem(),
  hareket: (a) => {
    azalt = a;
    try {
      localStorage.setItem(HAREKET_ANAHTARI, String(a));
    } catch {
      // Kaydedilemezse yalnızca bu oturumda geçerli.
    }
  },
});
let oda = odaKur();

const girdi = girdiKur(tuval, ui.cubuk, {
  eylem: () => eylem(),
  menu: () => menuDegistir(),
  sec: (adim) => ui.sec(adim),
  onayla: () => ui.onayla() || eylem(),
});

function menuDegistir(): void {
  if (mod === "baslik" || oda.durum.adim === "bitti") return;
  duraklat = !duraklat;
  ui.menu(duraklat, azalt);
}

function bastanKur(): void {
  gecisler.clear();
  atlaniyor = false;
  S.sahne.traverse((n) => {
    if (n instanceof THREE.Mesh || n instanceof THREE.Points || n instanceof THREE.Line) n.geometry.dispose();
    if (n instanceof THREE.Light) n.dispose();
  });
  S = sahneKur();
  oda = odaKur();
  zamanHizi = 1;
  hatIsigi = usumeSoylendi = false;
  hedefAci = Math.PI;
  ilerlet = null;
  ui.konusma(null);
  ui.altyazi(null);
  ui.atla(false);
  ui.karart(0);
}

function baslat(): void {
  mod = "gez";
  ui.baslat();
  ui.isi(oda.durum.isi, ayarlar.isi.enCok);
  ui.saat("23.58");
  gorevGoster(oda.durum);
  kamerayiYerlestir(1);
}

// --- Konuşma ---

let ilerlet: (() => void) | null = null;
const doldur = (metin: string): string =>
  metin.replace("{kahraman}", S.kisi.ad).replace("{soz}", S.kisi.tutulmamisSoz ?? "");
const kimAdi = (kim?: string): string | undefined =>
  kim === "kahraman" ? S.kisi.ad : kim ? (karakterler[kim]?.ad ?? kim) : undefined;

async function konus(satirlar: Satir[]): Promise<void> {
  for (const s of satirlar) {
    ui.konusma({ kim: kimAdi(s.kim), metin: doldur(s.metin) });
    await new Promise<void>((r) => (ilerlet = r));
  }
  ilerlet = null;
  ui.konusma(null);
}
const anlat = (m: { kim?: string; satirlar: string[] }): Promise<void> => konus(m.satirlar.map((metin) => ({ kim: m.kim, metin })));

/** Oyuncuyu durdurup bir olay oynatır, sonra yürüyüşü geri verir. */
async function olay(is: () => Promise<void>): Promise<void> {
  mod = "sahne";
  const kurulum = S;
  await is();
  if (S === kurulum && oda.durum.adim !== "bitti") mod = "gez";
}

// --- Dokunulabilen şeyler ---

type Dokunma = { yer: THREE.Vector3; boy: number; r: number; metin: string; yap(): Promise<void> };

function dokunulabilir(): Dokunma[] {
  const { sokak, ev } = S;
  switch (oda.durum.adim) {
    case "aksam":
    case "cagri": {
      const donuk = oda.durum.adim === "cagri";
      const d: Dokunma[] = [
        {
          yer: sokak.yerler.mangal, boy: 1.6, r: 2.3, metin: M.etiket.mangal,
          yap: async () => {
            const ilk = !oda.durum.mangalKullanildi;
            oda.gonder({ tur: "isin" });
            await anlat(!ilk ? M.mangal.bos : donuk ? M.mangal.donuk : M.mangal.aksam);
          },
        },
      ];
      if (donuk) {
        d.push(
          { yer: sokak.yerler.kartopu, boy: 2.5, r: 1.7, metin: M.etiket.kartopu, yap: () => anlat(M.kartopu) },
          { yer: sokak.yerler.kapi, boy: 3, r: 2.2, metin: M.etiket.kapi, yap: eveGir },
        );
      }
      return d;
    }
    case "ev":
      return [
        { yer: ev.yerler.bardak, boy: 1.75, r: 1.5, metin: M.etiket.bardak, yap: kararSor },
        { yer: ev.yerler.soba, boy: 2.1, r: 1.4, metin: M.etiket.soba, yap: kararSor },
      ];
    case "balkon":
      return [{ yer: ev.yerler.balkon, boy: 2.1, r: 1.5, metin: M.etiket.balkon, yap: balkonaCik }];
    default:
      return [];
  }
}

let yakindaki: Dokunma | null = null;
function yakiniBul(): void {
  yakindaki = null;
  if (mod === "gez" && !duraklat) {
    let enAz = Infinity;
    for (const d of dokunulabilir()) {
      const u = Math.hypot(d.yer.x - S.kahraman.kok.position.x, d.yer.z - S.kahraman.kok.position.z);
      if (u < d.r && u < enAz) [enAz, yakindaki] = [u, d];
    }
  }
  if (!yakindaki) return ui.etiket(null);
  const p = yakindaki.yer.clone().setY(yakindaki.boy).project(kamera);
  const x = THREE.MathUtils.clamp(((p.x + 1) / 2) * innerWidth, 90, innerWidth - 90);
  ui.etiket(yakindaki.metin, x, Math.max(150, ((1 - p.y) / 2) * innerHeight));
}

function eylem(): void {
  if (duraklat) return;
  if (ilerlet) return ilerlet();
  if (mod !== "gez" || !yakindaki) return;
  const { yer, yap } = yakindaki;
  const k = S.kahraman.kok.position;
  hedefAci = Math.atan2(yer.x - k.x, yer.z - k.z);
  void olay(yap);
}

// --- Sahneler ---

async function saatDurur(): Promise<void> {
  const { sokak, sis, kahraman } = S;
  const { hat, yerler } = sokak;
  oda.gonder({ tur: "saatDurdu" });
  ui.atla(true);
  hedefAci = Math.PI;

  // 1. Saat 23.59 olur ve her şey durur
  const s = yerler.saat;
  const isik = { gok: sokak.gokIsigi.intensity, ay: sokak.ay.intensity };
  await cekim(1.5, v3(0.6, 3.6, -33), v3(-1.4, 4.3, -35.4), s.clone(), s.clone(), (p) => {
    const son = Math.max(0, p - 0.75) / 0.25;
    sokak.saatKur(23 * 60 + 58 + yumusak(son));
  });
  sokak.donmaAni();
  ui.saat("23.59", true);
  ui.altyazi(M.durus.saat, true);
  await cekim(2.2, v3(-1.4, 4.3, -35.4), v3(-1.9, 4.5, -36.2), s.clone(), s.clone(), (p) => {
    zamanHizi = Math.max(0, 1 - p * 3);
    sokak.camlar.color.setScalar(1 - 0.45 * p);
    sokak.gokIsigi.intensity = isik.gok * (1 - 0.3 * p);
    sokak.ay.intensity = isik.ay * (1 - 0.2 * p);
    sis.color.set("#7a2036").lerp(new THREE.Color("#4a1022"), p);
  });
  zamanHizi = 0;

  // 2. Kar, kartopu ve zıplayan çocuk havada
  ui.altyazi(M.durus.kar);
  await cekim(3.4, v3(3.6, 1.1, -31.8), v3(1.4, 1.2, -32), v3(0.6, 1.5, -36.2), v3(0.2, 1.6, -36.2));

  // 3. Ampuller kalkar
  ui.altyazi(M.durus.teller);
  sokak.teller.visible = false;
  hatIsigi = true;
  await cekim(4.8, v3(0, 1.5, -17), v3(0, 2.6, -20), v3(0, 6, -34), v3(0, 9.5, -36), (p) => hat.donustur(p * 0.93));

  // 4. Tren
  ui.altyazi(M.durus.tren);
  const bas = hat.durak * 0.4;
  const orta = hat.durak * 0.8;
  await gecis(6, (p) => {
    const yer = bas + (orta - bas) * p;
    hat.donustur(0.93 + 0.07 * p);
    hat.tren(yer);
    kamera.position.lerpVectors(v3(-3, 10.5, -46), v3(-1, 11, -42), azalt ? 1 : p);
    bakis.copy(hat.nokta(yer - 6));
  });

  // 5. Balkon
  ui.altyazi(M.durus.balkon);
  await cekim(5, v3(5, 3.4, -38), v3(4.5, 3, -40), v3(-6, 10, -57), v3(-1, 9.6, -58), (p) => {
    const e = 1 - (1 - p) ** 2.4;
    hat.tren(orta + (hat.durak - orta) * e);
  });

  await karart(0, 1);
  ui.altyazi(null);
  ui.atla(false);
  atlaniyor = false;
  kahraman.kok.position.set(0, 0, SAAT_CIZGISI - 0.5);
  oda.gonder({ tur: "trenYanasti" });
  kamerayiYerlestir(1);
  await karart(1, 0);
}

async function eveGir(): Promise<void> {
  await karart(0, 1);
  const { sokak, ev, kahraman } = S;
  sokak.kok.visible = false;
  ev.kok.visible = true;
  S.sahne.fog = null;
  kahraman.kok.position.copy(ev.giris);
  kahraman.kok.rotation.y = hedefAci = -2.4;
  oda.gonder({ tur: "eveGir" });
  kamerayiYerlestir(1);
  await karart(1, 0);
  await anlat(M.evGiris);
}

async function kararSor(): Promise<void> {
  const { ev, kahraman } = S;
  const dikey = kamera.aspect < 1;
  const yakin = v3(2, dikey ? 3.4 : 2.7, dikey ? 9.5 : 5.6);
  void cekim(0.8, kamera.position.clone(), yakin, bakis.clone(), v3(2, dikey ? -0.6 : -0.1, -0.6));
  const secim = await new Promise<"A" | "B" | null>((r) => ui.karar(kararlar[KARAR], r));
  if (!secim) return;

  if (secim === "A") {
    const b = ev.bardak;
    hedefAci = Math.atan2(b.position.x - kahraman.kok.position.x, b.position.z - kahraman.kok.position.z);
    const ilk = b.position.clone();
    const egim = b.quaternion.clone();
    ev.isiltilar.boyut.setX(14, 0);
    ev.isiltilar.boyut.needsUpdate = true;
    const damla = b.getObjectByName("damlalar")!;
    await gecis(1.4, (p) => {
      const e = yumusak(p);
      b.position.lerpVectors(ilk, ev.bardakMasada, e);
      b.position.y += Math.sin(e * Math.PI) * 0.5;
      b.quaternion.slerpQuaternions(egim, new THREE.Quaternion(), e);
      damla.scale.setScalar(1 - e);
      damla.position.y = -e * 0.2;
    });
  } else {
    const ilk = ev.kor.position.clone();
    const el = v3(0, 0, 0);
    hedefAci = Math.atan2(ilk.x - kahraman.kok.position.x, ilk.z - kahraman.kok.position.z);
    await gecis(1.3, (p) => {
      kahraman.kok.getWorldPosition(el);
      el.y += S.kisi.gorunus.boy * 0.55;
      ev.kor.position.lerpVectors(ilk, el, yumusak(p));
      ev.kor.position.y += Math.sin(p * Math.PI) * 0.6;
      ev.kor.scale.setScalar(1 - Math.max(0, p - 0.85) / 0.15);
    });
    ev.kor.visible = false;
  }
  oda.gonder({ tur: "kararVer", karar: KARAR, secenek: secim });
  await konus(kararlar[KARAR].secenekler[secim].sonuc.map((metin) => ({ metin })));
  await gecis(0.9, (p) => ev.kapi(yumusak(p)));
}

async function balkonaCik(): Promise<void> {
  const { ev, kahraman, sokak } = S;
  const k0 = kamera.position.clone();
  const b0 = bakis.clone();
  const p0 = kahraman.kok.position.clone();
  hedefAci = Math.atan2(ev.makinist.kok.position.x + 0.5, -1.4);
  await cekim(1.4, k0, v3(1.0, 1.75, -0.2), b0, v3(0.1, kamera.aspect < 1 ? 0.7 : 1.0, -4.3), (p) => {
    kahraman.kok.position.lerpVectors(p0, v3(-0.6, 0, -3.1), yumusak(p));
    kahraman.oynat(1 / 60, p < 0.9 ? 0.6 : 0);
  });
  await konus(M.balkonKonusma);
  await karart(0, 1);

  oda.gonder({ tur: "treneBin" });
  ev.kok.visible = kahraman.kok.visible = false;
  sokak.kok.visible = true;
  S.sahne.fog = S.sis;
  const { hat } = sokak;
  const kalkis = cekim(9, v3(-9, 7.5, -38), v3(-6, 11, -34), v3(6, 11, -58), v3(-14, 40, -150), (p) => {
    hat.tren(hat.durak + (hat.boy - hat.durak + 45) * p ** 2.2);
  });
  await karart(1, 0);
  await gecis(2.2);
  const secim = oda.durum.kararlar[KARAR];
  ui.son(kararlar[KARAR].secenekler[secim].ozet, oda.durum.isi);
  await kalkis;
}

// --- Kare ---

const hedefKamera = v3(0, 0, 0);
const hedefBakis = v3(0, 0, 0);

/** Yürürken kamera. `oran` 1 ise hemen yerine atlar. */
function kamerayiYerlestir(oran: number): void {
  const k = S.kahraman.kok.position;
  const dikey = kamera.aspect < 1;
  if (S.ev.kok.visible) {
    hedefKamera.set(k.x * (dikey ? 0.5 : 0.22) - 0.1, dikey ? 4.4 : 3.9, dikey ? 12 : 7.6);
    hedefBakis.set(k.x * (dikey ? 0.5 : 0.22) - 0.1, 1.05, -0.9);
  } else {
    hedefKamera.set(k.x * 0.7, dikey ? 4.2 : 3.5, k.z + (dikey ? 8.6 : 7));
    hedefBakis.set(k.x * 0.85, (dikey ? 2.2 : 2.35) + (oda.durum.adim === "cagri" ? 0.9 : 0), k.z - 6);
  }
  kamera.position.lerp(hedefKamera, oran);
  bakis.lerp(hedefBakis, oran);
}

function yuru(dt: number): void {
  const { kahraman, ev, sokak } = S;
  const { x, y } = girdi.yon();
  const siddet = Math.hypot(x, y);
  const hiz = ayarlar.yurumeHizi * hizCarpani(oda.durum, KURALLAR);
  const p = kahraman.kok.position;
  let gidilen = 0;
  if (siddet > 0) {
    const yer: { engeller: Engel[]; alan: Alan } = ev.kok.visible ? ev : sokak;
    const yeni = yerlestir({ x: p.x + x * hiz * dt, z: p.z - y * hiz * dt }, YARICAP, yer.engeller, yer.alan);
    gidilen = Math.hypot(yeni.x - p.x, yeni.z - p.z);
    p.set(yeni.x, 0, yeni.z);
    hedefAci = Math.atan2(x, -y);
    oda.gonder({ tur: "yuru", metre: gidilen });
  }
  kahraman.oynat(dt, Math.min(1, gidilen / (ayarlar.yurumeHizi * dt)));
  if (oda.durum.adim === "aksam" && p.z < SAAT_CIZGISI) void olay(saatDurur);
}

function kare(dt: number): void {
  gecen += dt;
  for (const g of [...gecisler]) {
    g.t = atlaniyor ? g.sure : Math.min(g.sure, g.t + dt);
    g.fn(g.t / g.sure);
    if (g.t >= g.sure) {
      gecisler.delete(g);
      g.bitti();
    }
  }

  const { kahraman, sokak, kar } = S;
  if (mod === "gez") {
    yuru(dt);
    kamerayiYerlestir(1 - Math.exp(-dt * 5));
  } else if (mod === "baslik") {
    const t = azalt ? 0 : Math.sin(gecen * 0.12);
    kamera.position.set(kamera.aspect < 1 ? 0.6 : -2.6 + t * 0.6, 2.1, 9.5);
    bakis.set(-1.5 + t * 0.6, kamera.aspect < 1 ? 2.6 : 4.6, -20);
    kahraman.oynat(dt, 0);
  } else if (ilerlet || oda.durum.adim === "ev") kahraman.oynat(dt, 0);

  const fark = Math.atan2(Math.sin(hedefAci - kahraman.kok.rotation.y), Math.cos(hedefAci - kahraman.kok.rotation.y));
  kahraman.kok.rotation.y += fark * Math.min(1, dt * 12);

  if (sokak.kok.visible) {
    kar.zaman.value += dt * zamanHizi;
    if (zamanHizi > 0) sokak.oynat(dt * zamanHizi);
    if (hatIsigi) sokak.hat.oynat(azalt ? 0 : gecen);
    const m = kahraman.kok.position;
    sokak.ay.target.position.set(0, 0, Math.round(m.z / 4) * 4 - 6);
    sokak.ay.position.copy(sokak.ay.target.position).add(v3(-9, 20, 13));
  }
  kamera.lookAt(bakis);
}

function boyutla(): void {
  kamera.aspect = innerWidth / innerHeight;
  // Dar ekranda yatay görüş daralmasın
  kamera.fov = kamera.aspect < 1 ? 62 : 45;
  kamera.updateProjectionMatrix();
  cizer.setPixelRatio(Math.min(2, devicePixelRatio) * kalite);
  cizer.setSize(innerWidth, innerHeight, false);
  Isiltilar.ekran(cizer.domElement.height, kamera.fov);
}

// Yavaş makinede çözünürlüğü düşürür: 60 karelik ortalama 24 ms'yi aşarsa bir basamak iner.
let kalite = 1;
let olcum = { kare: 0, sure: 0 };
function kaliteAyarla(dt: number): void {
  if (dt > 0.25) return;
  olcum.kare++;
  olcum.sure += dt;
  if (olcum.kare < 60) return;
  if (olcum.sure / 60 > 0.024 && kalite > 0.5) {
    kalite -= 0.25;
    boyutla();
  }
  olcum = { kare: 0, sure: 0 };
}

addEventListener("resize", boyutla);
boyutla();
let onceki = performance.now();
cizer.setAnimationLoop((simdi) => {
  const gercek = Math.max(0, (simdi - onceki) / 1000);
  onceki = simdi;
  kaliteAyarla(gercek);
  girdi.yokla();
  if (!duraklat) kare(Math.min(0.05, gercek));
  yakiniBul();
  cizer.render(S.sahne, kamera);
});

if (import.meta.env.DEV) {
  Object.assign(window, {
    __oyun: {
      cizer,
      kamera,
      get S() { return S; },
      get durum() { return oda.durum; },
      git: (x: number, z: number) => S.kahraman.kok.position.set(x, 0, z),
    },
  });
}
