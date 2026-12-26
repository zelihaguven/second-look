// Finds the model's quotes inside the original text, so doubtful parts can stay blurred in place.
import type { Claim } from "./prompts";

export type Segment =
  | { readonly kind: "plain"; readonly text: string }
  | { readonly kind: "claim"; readonly text: string; readonly claim: Claim };

export interface LocatedText {
  readonly segments: readonly Segment[];
  /** Claims whose quote is not in the text, is reworded, or overlaps another one. */
  readonly unplaced: readonly Claim[];
}

interface Normalized {
  readonly text: string;
  /** For each normalized character, its index in the original text. */
  readonly indexes: readonly number[];
}

/** Ignores case, whitespace runs and quote style, which models often change when quoting. */
function normalize(original: string): Normalized {
  let text = "";
  const indexes: number[] = [];
  for (let i = 0; i < original.length; i += 1) {
    let char = original.charAt(i);
    if (/\s/.test(char)) {
      if (text === "" || text.endsWith(" ")) continue;
      char = " ";
    }
    char = char.replace(/[“”]/, '"').replace(/[‘’]/, "'").replace(/[–—]/, "-").toLowerCase();
    text += char;
    for (let n = 0; n < char.length; n += 1) indexes.push(i);
  }
  return { text, indexes };
}

function normalizeQuote(quote: string): string {
  return normalize(quote).text.replace(/^["'\s.…]+|["'\s.,;:…]+$/g, "");
}

/** How long the place in the text may be, compared to the quote. Beyond this it is a coincidence. */
const MAX_STRETCH = 2;
/** Keeps a repetitive text from freezing the panel. */
const MAX_PLACES = 50;
const WORD_CHAR = /[\p{L}\p{N}_]/u;

interface Match {
  readonly at: number;
  readonly length: number;
  readonly isFull: boolean;
}

/** True when a cut at this position would split a word, or a number such as 3.5 or 1,200. */
function splitsWord(source: string, at: number): boolean {
  if (WORD_CHAR.test(source.charAt(at - 1)) && WORD_CHAR.test(source.charAt(at))) return true;
  return (
    /^\d[.,]\d$/.test(source.slice(at - 1, at + 2)) ||
    /^\d[.,]\d$/.test(source.slice(Math.max(0, at - 2), at + 1))
  );
}

/** Like indexOf, but finds whole words only. */
function indexOfWords(source: string, phrase: string, from: number): number {
  let at = source.indexOf(phrase, from);
  while (at !== -1 && (splitsWord(source, at) || splitsWord(source, at + phrase.length))) {
    at = source.indexOf(phrase, at + 1);
  }
  return at;
}

/** Finds all words in order, from the first word to the last. Null if one is missing. */
function findInOrder(source: string, words: readonly string[], from: number): Match | null {
  let first = -1;
  let end = from;
  let next = 0;

  while (next < words.length) {
    let phrase = "";
    let at = end;
    for (; next < words.length; next += 1) {
      const longer = phrase === "" ? words[next]! : `${phrase} ${words[next]}`;
      const longerAt = indexOfWords(source, longer, at);
      if (longerAt === -1) break;
      phrase = longer;
      at = longerAt;
    }
    if (phrase === "") return null;
    if (first === -1) first = at;
    end = at + phrase.length;
  }
  return first === -1 ? null : { at: first, length: end - first, isFull: false };
}

/**
 * Places a quote that skips words or lines: from its first word to its last, with what it skipped.
 * The skipped words stay blurred too, because the model may have changed them instead.
 * A quote often starts with a common word, so later places are tried when the first is too long.
 */
function findWithGaps(source: string, quote: string): Match | null {
  if (quote.length > source.length) return null;
  const words = quote.split(/(?:\s|\.{3}|…)+/).filter((word) => word !== "");
  let from = 0;
  for (let attempt = 1; attempt <= MAX_PLACES; attempt += 1) {
    const match = findInOrder(source, words, from);
    if (!match) return null;
    if (match.length <= quote.length * MAX_STRETCH) return match;
    from = match.at + 1;
  }
  return null;
}

function findQuote(source: string, quote: string): Match | null {
  if (quote === "") return null;
  const at = source.indexOf(quote);
  return at === -1 ? findWithGaps(source, quote) : { at, length: quote.length, isFull: true };
}

export function locateClaims(text: string, claims: readonly Claim[]): LocatedText {
  const source = normalize(text);
  const matches = claims.map((claim) => ({
    claim,
    match: findQuote(source.text, normalizeQuote(claim.text)),
  }));
  // Full quotes first, so one with gaps never takes their place.
  const ordered = [
    ...matches.filter(({ match }) => match?.isFull),
    ...matches.filter(({ match }) => !match?.isFull),
  ];
  const found: { start: number; end: number; claim: Claim }[] = [];

  for (const { claim, match } of ordered) {
    if (!match) continue;
    const start = source.indexes[match.at];
    const last = source.indexes[match.at + match.length - 1];
    if (start === undefined || last === undefined) continue;
    const overlaps = found.some((other) => start < other.end && last >= other.start);
    if (!overlaps) found.push({ start, end: last + 1, claim });
  }
  const unplaced = claims.filter((claim) => !found.some((other) => other.claim === claim));

  found.sort((a, b) => a.start - b.start);
  const segments: Segment[] = [];
  let position = 0;
  for (const { start, end, claim } of found) {
    if (start > position) segments.push({ kind: "plain", text: text.slice(position, start) });
    segments.push({ kind: "claim", text: text.slice(start, end), claim });
    position = end;
  }
  if (position < text.length) segments.push({ kind: "plain", text: text.slice(position) });
  return { segments, unplaced };
}
