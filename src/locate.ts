// Finds the model's quotes inside the original text, so doubtful parts can stay blurred in place.
import type { Claim } from "./prompts";

export type Segment =
  | { readonly kind: "plain"; readonly text: string }
  | { readonly kind: "claim"; readonly text: string; readonly claim: Claim };

export interface LocatedText {
  readonly segments: readonly Segment[];
  /** Claims whose quote does not appear in the text, or overlaps an earlier one. */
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

export function locateClaims(text: string, claims: readonly Claim[]): LocatedText {
  const source = normalize(text);
  const found: { start: number; end: number; claim: Claim }[] = [];
  const unplaced: Claim[] = [];

  for (const claim of claims) {
    const quote = normalizeQuote(claim.text);
    const at = quote === "" ? -1 : source.text.indexOf(quote);
    const start = source.indexes[at];
    const last = source.indexes[at + quote.length - 1];
    const overlaps =
      start !== undefined &&
      last !== undefined &&
      found.some((other) => start < other.end && last >= other.start);
    if (start === undefined || last === undefined || overlaps) unplaced.push(claim);
    else found.push({ start, end: last + 1, claim });
  }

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
