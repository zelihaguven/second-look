export type Girdi = {
  /** Ekrana göre yön, uzunluğu en çok 1. y yukarı. */
  yon(): { x: number; y: number };
  /** Oyun kolunu her karede yoklar. */
  yokla(): void;
};

export type Komutlar = { eylem(): void; menu(): void; sec(adim: 1 | -1): void; onayla(): void };

const TUSLAR: Record<string, [number, number]> = {
  KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0],
};
const OLU_BOLGE = 0.2;
const CUBUK_PX = 56;

export function girdiKur(tuval: HTMLElement, cubuk: HTMLElement, komut: Komutlar): Girdi {
  const basili = new Set<string>();
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "Escape") return komut.menu();
    if (TUSLAR[e.code]) {
      if (e.code.startsWith("Arrow")) e.preventDefault();
      basili.add(e.code);
      if (!e.repeat && TUSLAR[e.code][0]) komut.sec(TUSLAR[e.code][0] as 1 | -1);
      return;
    }
    const dugmede = document.activeElement instanceof HTMLButtonElement;
    if (e.code === "KeyE" || ((e.code === "Enter" || e.code === "Space") && !dugmede)) {
      e.preventDefault();
      if (!e.repeat) komut.eylem();
    } else if (e.repeat && dugmede) e.preventDefault();
  });
  addEventListener("keyup", (e) => basili.delete(e.code));
  addEventListener("blur", () => basili.clear());

  let parmak: { id: number; x: number; y: number; dx: number; dy: number } | null = null;
  tuval.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || parmak || e.clientX > innerWidth * 0.65) return;
    tuval.setPointerCapture(e.pointerId);
    parmak = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    cubuk.style.translate = `${e.clientX}px ${e.clientY}px`;
    cubuk.hidden = false;
  });
  tuval.addEventListener("pointermove", (e) => {
    if (parmak?.id !== e.pointerId) return;
    const u = Math.max(CUBUK_PX, Math.hypot(e.clientX - parmak.x, e.clientY - parmak.y));
    parmak.dx = (e.clientX - parmak.x) / u;
    parmak.dy = (parmak.y - e.clientY) / u;
    (cubuk.firstElementChild as HTMLElement).style.translate = `${parmak.dx * CUBUK_PX}px ${-parmak.dy * CUBUK_PX}px`;
  });
  const birak = (e: PointerEvent): void => {
    if (parmak?.id !== e.pointerId) return;
    parmak = null;
    cubuk.hidden = true;
    (cubuk.firstElementChild as HTMLElement).style.translate = "0 0";
  };
  tuval.addEventListener("pointerup", birak);
  tuval.addEventListener("pointercancel", birak);

  const kol = { x: 0, y: 0, eylem: false, menu: false, yatay: 0 };
  return {
    yokla() {
      const g = navigator.getGamepads?.().find((p) => p?.connected);
      if (!g) {
        kol.x = kol.y = 0;
        return;
      }
      const x = (g.axes[0] ?? 0) + (g.buttons[15]?.pressed ? 1 : 0) - (g.buttons[14]?.pressed ? 1 : 0);
      const y = -(g.axes[1] ?? 0) + (g.buttons[12]?.pressed ? 1 : 0) - (g.buttons[13]?.pressed ? 1 : 0);
      const etkin = Math.hypot(x, y) > OLU_BOLGE;
      kol.x = etkin ? x : 0;
      kol.y = etkin ? y : 0;
      const yatay = Math.abs(x) > 0.6 ? Math.sign(x) : 0;
      if (yatay && yatay !== kol.yatay) komut.sec(yatay as 1 | -1);
      kol.yatay = yatay;
      const a = !!g.buttons[0]?.pressed;
      if (a && !kol.eylem) komut.onayla();
      kol.eylem = a;
      const m = !!g.buttons[9]?.pressed;
      if (m && !kol.menu) komut.menu();
      kol.menu = m;
    },
    yon() {
      let x = kol.x + (parmak?.dx ?? 0);
      let y = kol.y + (parmak?.dy ?? 0);
      for (const t of basili) {
        x += TUSLAR[t][0];
        y += TUSLAR[t][1];
      }
      const u = Math.hypot(x, y);
      return u > 1 ? { x: x / u, y: y / u } : { x, y };
    },
  };
}
