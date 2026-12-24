// Trust log: what the reader felt before the check and what they decided after it.
// Stored in chrome.storage.local, on this device only. Keeps a short excerpt, never the full text.

export const INSTINCTS = ["trust", "unsure", "distrust"] as const;
export const DECISIONS = ["use", "verify", "discard"] as const;

export type Instinct = (typeof INSTINCTS)[number];
export type Decision = (typeof DECISIONS)[number];

export interface TrustLogEntry {
  /** Epoch ms. */
  readonly decidedAt: number;
  readonly excerpt: string;
  readonly instinct: Instinct;
  readonly decision: Decision;
}

export const MAX_LOG_ENTRIES = 100;
export const MAX_EXCERPT_CHARS = 120;

const TRUST_LOG_KEY = "trustLog";

/** The decision that simply follows the first instinct. Anything else is a change of mind. */
const MATCHING_DECISION: Record<Instinct, Decision> = {
  trust: "use",
  unsure: "verify",
  distrust: "discard",
};

export function changedMind(entry: Pick<TrustLogEntry, "instinct" | "decision">): boolean {
  return MATCHING_DECISION[entry.instinct] !== entry.decision;
}

export function toExcerpt(text: string): string {
  const singleLine = text.trim().replace(/\s+/g, " ");
  if (singleLine.length <= MAX_EXCERPT_CHARS) return singleLine;
  return `${singleLine.slice(0, MAX_EXCERPT_CHARS - 1).trimEnd()}…`;
}

/** Newest first. The oldest entries drop off past the limit. */
export function addEntry(
  entries: readonly TrustLogEntry[],
  entry: TrustLogEntry,
): TrustLogEntry[] {
  return [entry, ...entries].slice(0, MAX_LOG_ENTRIES);
}

function isEntry(value: unknown): value is TrustLogEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.decidedAt === "number" &&
    typeof entry.excerpt === "string" &&
    INSTINCTS.includes(entry.instinct as Instinct) &&
    DECISIONS.includes(entry.decision as Decision)
  );
}

export function parseLog(value: unknown): TrustLogEntry[] {
  return Array.isArray(value) ? value.filter(isEntry) : [];
}

export async function loadTrustLog(): Promise<TrustLogEntry[]> {
  const stored = await chrome.storage.local.get(TRUST_LOG_KEY);
  return parseLog(stored[TRUST_LOG_KEY]);
}

export async function saveDecision(entry: TrustLogEntry): Promise<TrustLogEntry[]> {
  const entries = addEntry(await loadTrustLog(), entry);
  await chrome.storage.local.set({ [TRUST_LOG_KEY]: entries });
  return entries;
}

export async function clearTrustLog(): Promise<void> {
  await chrome.storage.local.remove(TRUST_LOG_KEY);
}
