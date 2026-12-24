import {
  getModelAvailability,
  ModelUnavailableError,
  quickCheck,
  type QuickCheckOutcome,
} from "./ai";
import { EXAMPLE_OUTCOME, EXAMPLE_TEXT } from "./example";
import { startEyes } from "./eyes";
import type { Claim } from "./prompts";
import {
  loadPendingSelection,
  onPendingSelection,
  type PendingSelection,
} from "./storage";
import {
  changedMind,
  clearTrustLog,
  loadTrustLog,
  saveDecision,
  toExcerpt,
  type Decision,
  type Instinct,
  type TrustLogEntry,
} from "./trustLog";

/** One screen per phase. Elements with `data-in` show only in the phases they list. */
type Phase = "empty" | "ask" | "checking" | "pause" | "decide" | "done";
type Signal = "go" | "wait" | "stop";

function requireElement<T extends Element = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id} in sidepanel.html`);
  return element as unknown as T;
}

const headline = requireElement("headline");
const subline = requireElement("subline");
const checkError = requireElement("check-error");
const selectionText = requireElement("selection-text");
const resultNotice = requireElement("result-notice");
const claimList = requireElement("claim-list");
const rawOutput = requireElement("raw-output");
const exampleButton = requireElement<HTMLButtonElement>("example-button");
const instinctChoices = requireElement<HTMLFieldSetElement>("instinct-choices");
const decisionChoices = requireElement<HTMLFieldSetElement>("decision-choices");
const firstEye = requireElement<SVGElement>("first-eye");
const secondEye = requireElement<SVGElement>("second-eye");
const trustLog = requireElement("trust-log");
const logSummary = requireElement("log-summary");
const logList = requireElement("log-list");
const clearLogButton = requireElement<HTMLButtonElement>("clear-log-button");
const modelStatus = requireElement("model-status");

/** The pause before a decision is possible. This is the point of the product, not a loading state. */
const PAUSE_MS = 3000;
const EXAMPLE_CHECK_MS = 1400;

const MODEL_STATUS_LABELS: Record<Availability, string> = {
  available: "Your text stays on this device.",
  downloadable: "Gemini Nano will download on the first check.",
  downloading: "Gemini Nano is downloading.",
  unavailable: "Gemini Nano is not available on this device. The example still works.",
};

const INSTINCT_LABELS: Record<Instinct, string> = {
  trust: "Yes",
  unsure: "Not sure",
  distrust: "No",
};

const DECISION_LABELS: Record<Decision, string> = {
  use: "Use it",
  verify: "Verify first",
  discard: "Don’t use it",
};

const INSTINCT_SIGNALS: Record<Instinct, Signal> = {
  trust: "go",
  unsure: "wait",
  distrust: "stop",
};

const DECISION_SIGNALS: Record<Decision, Signal> = {
  use: "go",
  verify: "wait",
  discard: "stop",
};

let currentText = "";
let isExample = false;
let logEntries: readonly TrustLogEntry[] = [];
/** The first instinct, kept from the result until the reader decides. */
let pendingInstinct: Instinct | null = null;
/** Incremented per selection and per run, so a slow reply never overwrites a newer state. */
let runId = 0;

function setText(element: HTMLElement, text: string): void {
  element.textContent = text;
  element.hidden = text === "";
}

function setPhase(phase: Phase, title: string, detail = ""): void {
  document.body.dataset.phase = phase;
  headline.textContent = title;
  subline.textContent = detail;
  for (const element of document.querySelectorAll<HTMLElement>("[data-in]")) {
    element.hidden = !element.dataset.in?.split(" ").includes(phase);
  }
  if (logEntries.length === 0) trustLog.hidden = true;
  decisionChoices.disabled = phase !== "decide";
}

function showEmpty(): void {
  setPhase(
    "empty",
    "Second Look",
    "Select an AI answer on any page, right-click and choose Second Look.",
  );
}

function showQuestion(): void {
  delete firstEye.dataset.signal;
  delete secondEye.dataset.signal;
  setPhase("ask", "Do you trust this?", "Go with your first instinct.");
}

function openText(text: string, example: boolean): void {
  runId += 1;
  currentText = text;
  isExample = example;
  pendingInstinct = null;
  selectionText.textContent = text;
  setText(checkError, "");
  setText(resultNotice, "");
  if (text === "") showEmpty();
  else showQuestion();
  scrollTo(0, 0);
}

function renderSelection(selection: PendingSelection | null): void {
  openText(selection?.text.trim() ?? "", false);
}

function createDetail(label: string, text: string): HTMLParagraphElement {
  const detail = document.createElement("p");
  detail.className = "claim-detail";
  const heading = document.createElement("b");
  heading.textContent = `${label} `;
  detail.append(heading, text);
  return detail;
}

function createClaimCard(claim: Claim, index: number): HTMLDetailsElement {
  const card = document.createElement("details");
  card.className = "claim";
  card.name = "claims";
  card.open = index === 0;
  card.dataset.risk = claim.risk;
  card.style.setProperty("--order", String(index));

  const risk = document.createElement("div");
  risk.className = "claim-risk";
  risk.textContent = `${claim.risk} risk ${claim.type}`.replace(/^./, (c) => c.toUpperCase());
  const quote = document.createElement("div");
  quote.className = "claim-quote";
  quote.textContent = `“${claim.text}”`;
  const summary = document.createElement("summary");
  summary.append(risk, quote);

  card.append(summary);
  if (claim.why) card.append(createDetail("Why:", claim.why));
  if (claim.verify) card.append(createDetail("Check:", claim.verify));
  return card;
}

function renderOutcome(outcome: QuickCheckOutcome): void {
  const notices: string[] = [];
  if (outcome.wasTruncated) notices.push("The text was long, so only the first part was checked.");

  if (outcome.kind === "raw") {
    notices.push("The model gave a loose answer this time. Here it is as it came.");
    claimList.replaceChildren();
    setText(rawOutput, outcome.rawText);
  } else {
    const { claims } = outcome.result;
    if (claims.length === 0) notices.push("Nothing here stands out as a claim to check.");
    claimList.replaceChildren(...claims.map(createClaimCard));
    setText(rawOutput, "");
  }
  setText(resultNotice, notices.join(" "));
}

function describeError(error: unknown): string {
  if (error instanceof ModelUnavailableError) return MODEL_STATUS_LABELS.unavailable;
  const message = error instanceof Error ? error.message : String(error);
  return `The check failed. ${message}`;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function check(thisRun: number): Promise<QuickCheckOutcome> {
  if (isExample) {
    await wait(EXAMPLE_CHECK_MS);
    return EXAMPLE_OUTCOME;
  }
  return quickCheck(currentText, (fraction) => {
    if (thisRun !== runId) return;
    subline.textContent =
      fraction < 1 ? `Downloading Gemini Nano, ${Math.round(fraction * 100)}%` : "";
  });
}

/** Shows the claims, but keeps the decision locked while the second eye opens. */
async function pauseThenAsk(thisRun: number): Promise<void> {
  setPhase("pause", "Wait. Look again.");
  scrollTo(0, 0);
  headline.focus({ preventScroll: true });
  await wait(PAUSE_MS);
  if (thisRun !== runId) return;
  setPhase("decide", "So, what now?");
}

async function runQuickCheck(instinct: Instinct): Promise<void> {
  runId += 1;
  const thisRun = runId;
  setText(checkError, "");
  firstEye.dataset.signal = INSTINCT_SIGNALS[instinct];
  setPhase("checking", "Reading it again…");

  try {
    const outcome = await check(thisRun);
    if (thisRun !== runId) return;
    renderOutcome(outcome);
    pendingInstinct = instinct;
    if (!isExample) void refreshModelStatus();
    await pauseThenAsk(thisRun);
  } catch (error: unknown) {
    if (thisRun !== runId) return;
    console.error("[Second Look] Quick check failed", error);
    showQuestion();
    setText(checkError, describeError(error));
  }
}

function createIris(signal: Signal): HTMLElement {
  const iris = document.createElement("i");
  iris.dataset.signal = signal;
  return iris;
}

function createLogItem(entry: TrustLogEntry): HTMLLIElement {
  const pair = document.createElement("span");
  pair.className = "pair";
  pair.setAttribute("aria-hidden", "true");
  pair.append(
    createIris(INSTINCT_SIGNALS[entry.instinct]),
    createIris(DECISION_SIGNALS[entry.decision]),
  );

  const excerpt = document.createElement("p");
  excerpt.className = "log-excerpt";
  excerpt.textContent = entry.excerpt;
  const path = document.createElement("p");
  path.className = "log-path";
  const date = new Date(entry.decidedAt).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
  });
  path.textContent = `${INSTINCT_LABELS[entry.instinct]} → ${DECISION_LABELS[entry.decision]}, ${date}`;
  const text = document.createElement("div");
  text.className = "log-text";
  text.append(excerpt, path);

  const item = document.createElement("li");
  item.append(pair, text);
  return item;
}

function renderLog(entries: readonly TrustLogEntry[]): void {
  logEntries = entries;
  const changed = entries.filter(changedMind).length;
  logSummary.textContent = `You changed your mind ${changed} of ${entries.length} times`;
  logList.replaceChildren(...entries.map(createLogItem));
}

async function decide(decision: Decision): Promise<void> {
  if (!pendingInstinct) return;
  const instinct = pendingInstinct;
  const thisRun = runId;
  pendingInstinct = null;
  decisionChoices.disabled = true;

  try {
    if (!isExample) {
      renderLog(
        await saveDecision({
          decidedAt: Date.now(),
          excerpt: toExcerpt(currentText),
          instinct,
          decision,
        }),
      );
    }
  } catch (error: unknown) {
    console.error("[Second Look] Could not save the decision", error);
    if (thisRun !== runId) return;
    pendingInstinct = instinct;
    setPhase("decide", "So, what now?", "That did not save. Try again.");
    return;
  }
  if (thisRun !== runId) return;

  secondEye.dataset.signal = DECISION_SIGNALS[decision];
  setPhase(
    "done",
    changedMind({ instinct, decision })
      ? "You changed your mind."
      : "Same answer, now on purpose.",
    isExample
      ? "That was an example, so it is not in your log. The text and the study were made up."
      : `${INSTINCT_LABELS[instinct]} → ${DECISION_LABELS[decision]}`,
  );
  scrollTo(0, 0);
  headline.focus({ preventScroll: true });
}

async function clearLog(): Promise<void> {
  if (!confirm("Clear the whole trust log?")) return;
  await clearTrustLog();
  renderLog([]);
  trustLog.hidden = true;
}

async function refreshModelStatus(): Promise<void> {
  const availability = await getModelAvailability();
  modelStatus.dataset.state = availability;
  modelStatus.textContent = MODEL_STATUS_LABELS[availability];
}

async function start(): Promise<void> {
  startEyes(firstEye.ownerSVGElement ?? firstEye);
  exampleButton.addEventListener("click", () => openText(EXAMPLE_TEXT, true));
  for (const button of instinctChoices.querySelectorAll("button")) {
    button.addEventListener("click", () => {
      void runQuickCheck(button.dataset.instinct as Instinct);
    });
  }
  for (const button of decisionChoices.querySelectorAll("button")) {
    button.addEventListener("click", () => void decide(button.dataset.decision as Decision));
  }
  clearLogButton.addEventListener("click", () => {
    clearLog().catch((error: unknown) => {
      console.error("[Second Look] Could not clear the trust log", error);
    });
  });

  onPendingSelection(renderSelection);
  renderLog(await loadTrustLog());
  renderSelection(await loadPendingSelection());
  await refreshModelStatus();
}

start().catch((error: unknown) => {
  console.error("[Second Look] Side panel failed to start", error);
  setText(checkError, "Something went wrong. Reopen the side panel.");
});
