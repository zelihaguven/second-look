import type { Karar, SecenekAdi } from "./veri";
import { metinler as M } from "./veri";

type Cocuk = Node | string;
function el<K extends keyof HTMLElementTagNameMap>(ad: K, ozellik: Partial<HTMLElementTagNameMap[K]> = {}, ...cocuklar: Cocuk[]): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(ad), ozellik);
  e.append(...cocuklar);
  return e;
}
const dugme = (metin: Cocuk, tikla: () => void, className = ""): HTMLButtonElement =>
  el("button", { type: "button", className, onclick: tikla }, metin);

// Isı göstergesi: içi ısıyla dolan cam nar
const NAR = `<svg viewBox="0 0 80 96" aria-hidden="true">
  <defs><clipPath id="nar-ic"><circle cx="40" cy="56" r="33"/></clipPath></defs>
  <path d="M28 25 25 4l9 9 6-11 6 11 9-9-3 21z" fill="var(--altin)"/>
  <circle cx="40" cy="56" r="36" fill="var(--koyu)"/>
  <g clip-path="url(#nar-ic)"><path id="nar-dolgu" d="M-40 0q20-7 40 0t40 0 40 0 40 0V90H-40z" fill="var(--kirmizi)"/></g>
  <path d="M19 45a24 24 0 0 1 11-12" fill="none" stroke="var(--kar)" stroke-width="5" stroke-linecap="round"/>
</svg>`;

export type Arayuz = ReturnType<typeof arayuzKur>;

export function arayuzKur(kok: HTMLElement, komut: { basla(): void; tekrar(): void; menu(): void; atla(): void; eylem(): void; hareket(azalt: boolean): void }) {
  const isiSayi = el("b");
  const isi = el("div", { className: "isi" });
  isi.innerHTML = NAR;
  isi.append(isiSayi);
  const dolgu = isi.querySelector<SVGPathElement>("#nar-dolgu")!;
  const gorev = el("p", { className: "gorev" });
  const saat = el("time", { className: "saat" });
  const menuAc = dugme("", komut.menu, "menu-ac");
  menuAc.ariaLabel = M.menu.ac;
  menuAc.append(el("i"), el("i"));
  const ust = el("header", { hidden: true }, isi, gorev, saat, menuAc);

  const etiketMetin = el("span");
  const etiket = dugme(el("kbd", {}, "E"), komut.eylem, "etiket");
  etiket.append(etiketMetin);
  etiket.tabIndex = -1;
  etiket.hidden = true;

  const altyazi = el("p", { className: "altyazi", hidden: true });
  altyazi.setAttribute("role", "status");
  const atla = dugme(M.atla, komut.atla, "atla");
  atla.hidden = true;
  const kim = el("b");
  const soz = el("p");
  const konusma = el("div", { className: "konusma", hidden: true }, kim, soz, el("i", { className: "ilerle" }));
  konusma.setAttribute("role", "status");
  const karar = el("section", { className: "karar", hidden: true });
  const cubuk = el("div", { className: "cubuk", hidden: true }, el("i"));

  const dokunmatik = matchMedia("(pointer: coarse)").matches;
  const baslik = el(
    "section",
    { className: "baslik" },
    el("h1", {}, M.baslik),
    el("p", {}, M.altBaslik),
    dugme(M.basla, komut.basla, "ana"),
    el("small", {}, dokunmatik ? M.kontroller.dokunma : M.kontroller.klavye),
  );

  const hareketKutu = el("input", { type: "checkbox", id: "hareket", onchange: () => komut.hareket(hareketKutu.checked) });
  const menu = el(
    "section",
    { className: "menu", hidden: true },
    el("h2", {}, M.menu.baslik),
    dugme(M.menu.devam, komut.menu, "ana"),
    dugme(M.menu.tekrar, komut.tekrar),
    el("label", {}, hareketKutu, M.menu.hareket),
    el("small", {}, M.kontroller.klavye),
    el("small", {}, M.kontroller.kol),
  );
  const son = el("section", { className: "son", hidden: true });
  const kararma = el("div", { className: "kararma" });

  kok.replaceChildren(ust, etiket, altyazi, konusma, kararma, atla, karar, cubuk, baslik, son, menu);
  konusma.addEventListener("click", komut.eylem);

  const odakla = (kap: HTMLElement): void => kap.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });

  return {
    cubuk,
    baslat() {
      baslik.hidden = son.hidden = karar.hidden = true;
      ust.hidden = false;
      (document.activeElement as HTMLElement | null)?.blur();
    },
    isi(deger: number, enCok: number) {
      isiSayi.textContent = String(deger);
      isi.ariaLabel = `${M.isi} ${deger}`;
      isi.classList.toggle("soguk", deger <= 3);
      dolgu.style.transform = `translateY(${88 - (deger / enCok) * 62}px)`;
    },
    /** Isı kazanılınca göstergenin yanında beliren sayı. */
    isiArtti(miktar: number) {
      const s = el("span", { className: "arti" }, `+${miktar}`);
      s.addEventListener("animationend", () => s.remove());
      isi.append(s);
    },
    gorev(metin: string) {
      gorev.textContent = metin;
    },
    saat(metin: string, dondu = false) {
      saat.textContent = metin;
      saat.classList.toggle("dondu", dondu);
    },
    etiket(metin: string | null, x = 0, y = 0) {
      etiket.hidden = !metin;
      if (!metin) return;
      if (etiketMetin.textContent !== metin) etiketMetin.textContent = metin;
      etiket.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
    },
    altyazi(metin: string | null, buyuk = false) {
      altyazi.hidden = !metin;
      altyazi.textContent = metin ?? "";
      altyazi.classList.toggle("buyuk", buyuk);
    },
    atla(gorunur: boolean) {
      atla.hidden = !gorunur;
      ust.hidden = gorunur;
    },
    konusma(satir: { kim?: string; metin: string } | null) {
      konusma.hidden = !satir;
      kim.hidden = !satir?.kim;
      kim.textContent = satir?.kim ?? "";
      soz.textContent = satir?.metin ?? "";
    },
    karar(k: Karar, sec: (s: SecenekAdi | null) => void) {
      const bitir = (s: SecenekAdi | null): void => {
        karar.hidden = true;
        sec(s);
      };
      const kart = (ad: SecenekAdi): HTMLButtonElement => {
        const s = k.secenekler[ad];
        const d = dugme(el("b", {}, s.metin), () => bitir(ad), "kart");
        d.append(el("span", {}, s.ipucu));
        return d;
      };
      karar.replaceChildren(el("h2", {}, k.soru), kart("A"), kart("B"), dugme(M.vazgec, () => bitir(null), "sade"));
      karar.hidden = false;
      odakla(karar);
    },
    son(ozet: string, kalanIsi: number) {
      ust.hidden = true;
      son.replaceChildren(
        el("h2", {}, M.son.baslik),
        el("p", {}, ozet),
        el("p", {}, `${M.son.isi}: ${kalanIsi}`),
        dugme(M.son.tekrar, komut.tekrar, "ana"),
        el("small", {}, M.son.not),
      );
      son.hidden = false;
      odakla(son);
    },
    menu(acik: boolean, azalt: boolean) {
      menu.hidden = !acik;
      hareketKutu.checked = azalt;
      if (acik) odakla(menu);
      else (document.activeElement as HTMLElement | null)?.blur();
    },
    karart(oran: number) {
      kararma.style.opacity = String(oran);
    },
    /** Açık paneldeki düğmeler arasında gezer. Panel yoksa false. */
    sec(adim: 1 | -1): boolean {
      const panel = [menu, son, karar, baslik].find((p) => !p.hidden);
      if (!panel) return false;
      const d = [...panel.querySelectorAll<HTMLElement>("button, input")];
      const i = d.indexOf(document.activeElement as HTMLElement);
      d[(i + adim + d.length) % d.length].focus();
      return true;
    },
    onayla(): boolean {
      const panel = [menu, son, karar, baslik].find((p) => !p.hidden);
      if (!panel) return false;
      const odak = document.activeElement as HTMLElement;
      (panel.contains(odak) ? odak : panel.querySelector<HTMLElement>("button")!).click();
      return true;
    },
  };
}
