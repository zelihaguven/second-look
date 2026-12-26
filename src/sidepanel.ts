import {
  CheckTimeoutError,
  getModelAvailability,
  ModelUnavailableError,
  prepareModel,
  quickCheck,
  type QuickCheckOutcome,
} from "./ai";
import { EXAMPLE_OUTCOME, EXAMPLE_TEXT } from "./example";
import { locateClaims } from "./locate";
import type { Claim } from "./prompts";
import {
  loadPendingSelection,
  onPendingSelection,
  type PendingSelection,
} from "./storage";

/**
 * waiting: checking whether the model is ready, or asking to download it.
 * reading: the model is working, everything is blurred.
 * focusing: the three-second pause, the text comes into focus except the doubtful parts.
 * ready: the doubtful parts can be opened.
 */
type Phase = "empty" | "waiting" | "reading" | "focusing" | "ready" | "failed";

function requireElement<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id} in sidepanel.html`);
  return element as T;
}

const textView = requireElement("text");
const note = requireElement("note");
const searchLink = requireElement<HTMLAnchorElement>("search-link");
const action = requireElement<HTMLButtonElement>("action");

/** Keep in step with --focus-time in sidepanel.css. The pause is the product, not a loading state. */
const FOCUS_MS = 3000;
const EXAMPLE_READING_MS = 900;
/** After this, say that waiting is normal. */
const LONG_WAIT_MS = 5000;
const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six"];

let currentRun = new AbortController();

/** Stops the previous text's check, so it neither holds up the model nor overwrites a newer state. */
function startRun(): AbortSignal {
  currentRun.abort();
  currentRun = new AbortController();
  return currentRun.signal;
}

function setPhase(phase: Phase): void {
  document.body.dataset.phase = phase;
}

function setFooter(
  message: string,
  button?: { readonly label: string; readonly onClick: () => void },
): void {
  note.textContent = message;
  searchLink.hidden = true;
  action.hidden = button === undefined;
  action.textContent = button?.label ?? "";
  action.onclick = button?.onClick ?? null;
}

function createSpan(className: string, text: string): HTMLSpanElement {
  const span = document.createElement("span");
  span.className = className;
  span.textContent = text;
  return span;
}

function showText(text: string): void {
  textView.dataset.length = text.length <= 260 ? "short" : text.length <= 700 ? "medium" : "long";
  textView.classList.remove("has-open");
  textView.replaceChildren(createSpan("plain", text));
  scrollTo(0, 0);
}

const EXAMPLE_ACTION = { label: "Try an example", onClick: () => void run(EXAMPLE_TEXT, true) };

function showEmpty(): void {
  startRun();
  setPhase("empty");
  showText("Select an AI answer on any page. Right-click. Choose Second Look.");
  setFooter("", EXAMPLE_ACTION);
}

function searchUrl(claim: Claim): string {
  const base =
    claim.type === "citation"
      ? "https://scholar.google.com/scholar?q="
      : "https://www.google.com/search?q=";
  return base + encodeURIComponent(claim.text);
}

function describeDoubts(count: number, wasTruncated: boolean): string {
  const doubts =
    count === 0
      ? "Nothing stands out. That does not make it true."
      : `${COUNT_WORDS[count] ?? count} ${count === 1 ? "part is" : "parts are"} still out of focus.`;
  return wasTruncated ? `${doubts} Only the first part of this long text was checked.` : doubts;
}

function createClaim(claim: Claim, text: string, summary: string): HTMLSpanElement {
  // A span, not a button: a button cannot wrap across lines inside a sentence.
  const span = createSpan("claim", text);
  span.setAttribute("role", "button");
  span.setAttribute("aria-expanded", "false");

  const toggle = (): void => {
    if (document.body.dataset.phase !== "ready") return;
    const isOpening = span.getAttribute("aria-expanded") === "false";
    for (const other of textView.querySelectorAll(".claim")) {
      other.setAttribute("aria-expanded", "false");
    }
    span.setAttribute("aria-expanded", String(isOpening));
    span.classList.add("seen");
    textView.classList.toggle("has-open", isOpening);
    setFooter(isOpening ? claim.why || "This needs a source." : summary);
    searchLink.href = searchUrl(claim);
    searchLink.hidden = !isOpening;
  };
  span.addEventListener("click", toggle);
  span.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    toggle();
  });
  return span;
}

/** Low-risk claims come into focus with the rest. Blurring them would only add noise. */
function renderOutcome(text: string, outcome: QuickCheckOutcome): string {
  const doubts = outcome.claims.filter((claim) => claim.risk !== "low");
  const { segments, unplaced } = locateClaims(text, doubts);
  const summary = describeDoubts(doubts.length, outcome.wasTruncated);

  textView.replaceChildren(
    ...segments.map((segment) =>
      segment.kind === "claim"
        ? createClaim(segment.claim, segment.text, summary)
        : createSpan("plain", segment.text),
    ),
    ...unplaced.map((claim) => {
      const span = createClaim(claim, claim.text, summary);
      span.classList.add("unplaced");
      return span;
    }),
  );
  return summary;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Says that the model is working, and after a while that waiting is normal. Returns a stop function. */
function showReading(): () => void {
  setFooter("Looking again…");
  const timer = setTimeout(() => {
    setFooter("Still looking. This runs on your device, so it can take a while.");
  }, LONG_WAIT_MS);
  return () => clearTimeout(timer);
}

async function run(text: string, isExample = false): Promise<void> {
  const signal = startRun();
  showText(text);
  setPhase("reading");
  let stopReading = showReading();
  signal.addEventListener("abort", () => stopReading());

  try {
    let outcome = EXAMPLE_OUTCOME;
    if (isExample) {
      await wait(EXAMPLE_READING_MS);
    } else {
      outcome = await quickCheck(text, {
        signal,
        onDownloadProgress: (fraction) => {
          if (signal.aborted) return;
          stopReading();
          if (fraction < 1) setFooter(`Downloading Gemini Nano, ${Math.round(fraction * 100)}%`);
          else stopReading = showReading();
        },
      });
    }
    if (signal.aborted) return;
    stopReading();

    const summary = renderOutcome(text, outcome);
    setPhase("focusing");
    setFooter("");
    await wait(FOCUS_MS);
    if (signal.aborted) return;

    setPhase("ready");
    for (const claim of textView.querySelectorAll<HTMLElement>(".claim")) claim.tabIndex = 0;
    setFooter(summary);
  } catch (error: unknown) {
    if (signal.aborted) return;
    stopReading();
    setPhase("failed");
    if (error instanceof ModelUnavailableError) {
      setFooter("Not checked. Gemini Nano does not run on this device.", EXAMPLE_ACTION);
      return;
    }
    console.error("[Second Look] Quick check failed", error);
    const reason = error instanceof CheckTimeoutError ? "It took too long." : "Something went wrong.";
    setFooter(`Not checked. ${reason}`, {
      label: "Try again",
      onClick: () => void run(text),
    });
  }
}

/** Starts at once when the model is ready. The first download needs a click, so it asks. */
async function openSelection(selection: PendingSelection | null): Promise<void> {
  const text = selection?.text.trim() ?? "";
  if (text === "") {
    showEmpty();
    // Nothing to check yet, so use the time. A real check reports its own errors.
    prepareModel().catch((error: unknown) => {
      console.warn("[Second Look] Could not load the model early", error);
    });
    return;
  }

  const signal = startRun();
  showText(text);
  setPhase("waiting");
  setFooter("");
  const availability = await getModelAvailability();
  if (signal.aborted) return;

  if (availability === "downloadable" || availability === "downloading") {
    setFooter("Chrome needs to download Gemini Nano once. It then runs on this device.", {
      label: "Download and look again",
      onClick: () => void run(text),
    });
    return;
  }
  await run(text);
}

function reportStartError(error: unknown): void {
  console.error("[Second Look] Side panel failed", error);
  setPhase("failed");
  setFooter("Something went wrong. Reopen the side panel.");
}

onPendingSelection((selection) => {
  openSelection(selection).catch(reportStartError);
});
loadPendingSelection().then(openSelection).catch(reportStartError);
