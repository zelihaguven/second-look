// Small life signs for the eyes: they follow the pointer and blink now and then.
// The phase styles in sidepanel.css do the rest.

const MAX_GAZE = 19;
const BLINK_MS = 130;

export function startEyes(eyes: SVGElement): void {
  document.addEventListener("pointermove", (event) => {
    const box = eyes.getBoundingClientRect();
    const dx = event.clientX - (box.left + box.width / 2);
    const dy = event.clientY - (box.top + box.height / 2);
    const distance = Math.hypot(dx, dy) || 1;
    const reach = Math.min(distance / 6, MAX_GAZE);
    eyes.style.setProperty("--gaze-x", `${(dx / distance) * reach}px`);
    eyes.style.setProperty("--gaze-y", `${(dy / distance) * reach}px`);
  });

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const blink = (): void => {
    document.body.classList.add("blink");
    setTimeout(() => document.body.classList.remove("blink"), BLINK_MS);
    setTimeout(blink, 2500 + Math.random() * 3500);
  };
  setTimeout(blink, 1500);
}
