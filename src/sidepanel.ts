import {
  initFirebase,
  quickCheck,
  type FirebaseStatus,
  type QuickCheckOutcome,
} from "./ai";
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

function requireElement<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing #${id} in sidepanel.html`);
  return element as T;
}

const emptyState = requireElement("empty-state");
const selectionView = requireElement("selection-view");
const selectionText = requireElement("selection-text");
const selectionMeta = requireElement("selection-meta");
const instinctChoices = requireElement<HTMLFieldSetElement>("instinct-choices");
const checkProgress = requireElement("check-progress");
const checkError = requireElement("check-error");
const resultView = requireElement("result-view");
const engineBadge = requireElement("engine-badge");
const resultNotice = requireElement("result-notice");
const resultSummary = requireElement("result-summary");
const claimList = requireElement("claim-list");
const rawOutput = requireElement("raw-output");
const decisionChoices = requireElement<HTMLFieldSetElement>("decision-choices");
const decisionStatus = requireElement("decision-status");
const trustLog = requireElement("trust-log");
const logSummary = requireElement("log-summary");
const logList = requireElement("log-list");
const clearLogButton = requireElement<HTMLButtonElement>("clear-log-button");
const firebaseStatus = requireElement("firebase-status");

/** The pause before a decision is possible. This is the point of the product, not a loading state. */
const PAUSE_SECONDS = 3;

const INSTINCT_LABELS: Record<Instinct, string> = {
  trust: "Trusted it",
  unsure: "Not sure",
  distrust: "Did not trust it",
};

const DECISION_LABELS: Record<Decision, string> = {
  use: "Use it",
  verify: "Verify first",
  discard: "Don’t use it",
};

const ENGINE_LABELS: Record<QuickCheckOutcome["engine"], string> = {
  "on-device": "On-device",
  cloud: "Cloud",
};

let currentText = "";
/** The first instinct, kept from the result until the reader decides. */
let pendingInstinct: Instinct | null = null;
/** Incremented per selection and per run, so a slow reply never overwrites a newer state. */
let runId = 0;

function setText(element: HTMLElement, text: string): void {
  element.textContent = text;
  element.hidden = text === "";
}

/** Marks the pressed button in a group, or clears the group when `chosen` is null. */
function markChoice(group: HTMLFieldSetElement, chosen: HTMLButtonElement | null): void {
  for (const button of group.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button === chosen));
  }
}

function resetCheck(): void {
  runId += 1;
  pendingInstinct = null;
  instinctChoices.disabled = false;
  markChoice(instinctChoices, null);
  decisionChoices.disabled = true;
  markChoice(decisionChoices, null);
  setText(decisionStatus, "");
  resultView.hidden = true;
  setText(checkProgress, "");
  setText(checkError, "");
}

function renderSelection(selection: PendingSelection | null): void {
  currentText = selection?.text.trim() ?? "";
  const hasText = currentText.length > 0;

  resetCheck();
  emptyState.hidden = hasText;
  selectionView.hidden = !hasText;
  if (!hasText) return;

  selectionText.textContent = currentText;
  selectionMeta.textContent = `${currentText.length.toLocaleString("en")} characters`;
}

function createClaimDetail(label: string, text: string): HTMLParagraphElement {
  const detail = document.createElement("p");
  detail.className = "claim-detail";
  const heading = document.createElement("b");
  heading.textContent = `${label} `;
  detail.append(heading, text);
  return detail;
}

function createClaimItem(claim: Claim): HTMLLIElement {
  const item = document.createElement("li");
  item.className = "claim";
  item.dataset.risk = claim.risk;

  const tags = document.createElement("div");
  tags.className = "claim-tags";
  const risk = document.createElement("span");
  risk.className = "claim-risk";
  risk.textContent = `${claim.risk} risk`;
  const type = document.createElement("span");
  type.className = "claim-type";
  type.textContent = claim.type;
  tags.append(risk, type);

  const quote = document.createElement("blockquote");
  quote.className = "claim-quote";
  quote.textContent = `“${claim.text}”`;

  item.append(tags, quote);
  if (claim.why) item.append(createClaimDetail("Why it might be wrong:", claim.why));
  if (claim.verify) item.append(createClaimDetail("How to verify:", claim.verify));
  return item;
}

function buildNotice(outcome: QuickCheckOutcome): string {
  const notices: string[] = [];
  if (outcome.engine === "cloud") {
    notices.push(
      "Gemini Nano was not available, so this check ran in the cloud and the selected text left your device.",
    );
  }
  if (outcome.wasTruncated) {
    notices.push("The selection was too long. Only the first part was checked.");
  }
  return notices.join(" ");
}

function renderOutcome(outcome: QuickCheckOutcome): void {
  engineBadge.textContent = ENGINE_LABELS[outcome.engine];
  engineBadge.dataset.engine = outcome.engine;
  setText(resultNotice, buildNotice(outcome));

  if (outcome.kind === "raw") {
    setText(resultSummary, "The model did not return a structured answer. This is its raw reply.");
    claimList.replaceChildren();
    setText(rawOutput, outcome.rawText);
  } else {
    const { claims, summary } = outcome.result;
    setText(resultSummary, summary || (claims.length === 0 ? "No checkable claims found." : ""));
    claimList.replaceChildren(...claims.map(createClaimItem));
    setText(rawOutput, "");
  }
  resultView.hidden = false;
}

function describeError(error: unknown): string {
  if (!navigator.onLine) {
    return "You are offline and Gemini Nano is not available on this machine, so the check could not run.";
  }
  const message = error instanceof Error ? error.message : String(error);
  return `The quick check failed. ${message}`;
}

/** Keeps the decision buttons locked for a few seconds after the result appears. */
async function pauseBeforeDecision(thisRun: number): Promise<void> {
  for (let left = PAUSE_SECONDS; left > 0; left -= 1) {
    setText(decisionStatus, `Take a second look. ${left}…`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    if (thisRun !== runId) return;
  }
  setText(decisionStatus, "");
  decisionChoices.disabled = false;
}

function createLogItem(entry: TrustLogEntry): HTMLLIElement {
  const item = document.createElement("li");
  const date = document.createElement("time");
  date.dateTime = new Date(entry.decidedAt).toISOString();
  date.textContent = new Date(entry.decidedAt).toLocaleDateString("en", {
    month: "short",
    day: "numeric",
  });
  const excerpt = document.createElement("p");
  excerpt.className = "log-excerpt";
  excerpt.textContent = entry.excerpt;
  const path = document.createElement("p");
  path.className = "log-path";
  path.dataset.changed = String(changedMind(entry));
  path.textContent = `${INSTINCT_LABELS[entry.instinct]} → ${DECISION_LABELS[entry.decision]}`;
  item.append(date, excerpt, path);
  return item;
}

function renderLog(entries: readonly TrustLogEntry[]): void {
  trustLog.hidden = entries.length === 0;
  const changed = entries.filter(changedMind).length;
  logSummary.textContent = `You changed your mind on ${changed} of ${entries.length}.`;
  logList.replaceChildren(...entries.map(createLogItem));
}

async function decide(button: HTMLButtonElement): Promise<void> {
  if (!pendingInstinct) return;
  const instinct = pendingInstinct;
  const thisRun = runId;
  const decision = button.dataset.decision as Decision;

  decisionChoices.disabled = true;
  markChoice(decisionChoices, button);
  try {
    const entries = await saveDecision({
      decidedAt: Date.now(),
      excerpt: toExcerpt(currentText),
      instinct,
      decision,
    });
    renderLog(entries);
    if (thisRun !== runId) return;
    pendingInstinct = null;
    setText(decisionStatus, "Saved to your trust log.");
  } catch (error: unknown) {
    console.error("[Second Look] Could not save the decision", error);
    if (thisRun !== runId) return;
    decisionChoices.disabled = false;
    markChoice(decisionChoices, null);
    setText(decisionStatus, "Could not save. Try again.");
  }
}

async function clearLog(): Promise<void> {
  if (!confirm("Clear the whole trust log?")) return;
  await clearTrustLog();
  renderLog([]);
}

async function runQuickCheck(button: HTMLButtonElement): Promise<void> {
  if (currentText === "") return;
  const instinct = button.dataset.instinct as Instinct;

  resetCheck();
  const thisRun = runId;
  instinctChoices.disabled = true;
  markChoice(instinctChoices, button);
  setText(checkProgress, "Checking…");

  try {
    const outcome = await quickCheck(currentText, (fraction) => {
      if (thisRun !== runId) return;
      setText(checkProgress, `Downloading Gemini Nano… ${Math.round(fraction * 100)}%`);
    });
    if (thisRun !== runId) return;
    renderOutcome(outcome);
    pendingInstinct = instinct;
    void pauseBeforeDecision(thisRun);
  } catch (error: unknown) {
    if (thisRun !== runId) return;
    console.error("[Second Look] Quick check failed", error);
    setText(checkError, describeError(error));
    // The first instinct stays locked after a result, so it cannot be edited in hindsight.
    instinctChoices.disabled = false;
    markChoice(instinctChoices, null);
  } finally {
    if (thisRun === runId) setText(checkProgress, "");
  }
}

const FIREBASE_STATUS_LABELS: Record<FirebaseStatus["state"], string> = {
  unconfigured: "Firebase not configured. Add src/firebaseConfig.ts.",
  ready: "Firebase connected. App Check token OK.",
  error: "App Check failed",
};

function renderFirebaseStatus(status: FirebaseStatus): void {
  const label = FIREBASE_STATUS_LABELS[status.state];
  firebaseStatus.dataset.state = status.state;
  firebaseStatus.textContent =
    status.state === "error" ? `${label}: ${status.message}` : label;
}

async function start(): Promise<void> {
  for (const button of instinctChoices.querySelectorAll("button")) {
    button.addEventListener("click", () => void runQuickCheck(button));
  }
  for (const button of decisionChoices.querySelectorAll("button")) {
    button.addEventListener("click", () => void decide(button));
  }
  clearLogButton.addEventListener("click", () => {
    clearLog().catch((error: unknown) => {
      console.error("[Second Look] Could not clear the trust log", error);
    });
  });
  onPendingSelection(renderSelection);
  renderSelection(await loadPendingSelection());
  renderLog(await loadTrustLog());
  renderFirebaseStatus(await initFirebase());
}

start().catch((error: unknown) => {
  console.error("[Second Look] Side panel failed to start", error);
  firebaseStatus.dataset.state = "error";
  firebaseStatus.textContent = "Something went wrong. Reopen the side panel.";
});
