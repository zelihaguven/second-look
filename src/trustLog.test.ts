import { describe, expect, test } from "vitest";
import {
  addEntry,
  changedMind,
  MAX_EXCERPT_CHARS,
  MAX_LOG_ENTRIES,
  parseLog,
  toExcerpt,
  type TrustLogEntry,
} from "./trustLog";

const entry: TrustLogEntry = {
  decidedAt: 1,
  excerpt: "Some answer",
  instinct: "trust",
  decision: "verify",
};

describe("changedMind", () => {
  test.each([
    ["trust", "use"],
    ["unsure", "verify"],
    ["distrust", "discard"],
  ] as const)("%s then %s is not a change", (instinct, decision) => {
    expect(changedMind({ instinct, decision })).toBe(false);
  });

  test("trust then verify is a change", () => {
    expect(changedMind(entry)).toBe(true);
  });
});

describe("toExcerpt", () => {
  test("collapses whitespace and keeps short text", () => {
    expect(toExcerpt("  one\n\n two ")).toBe("one two");
  });

  test("shortens long text to the limit", () => {
    const excerpt = toExcerpt("a".repeat(500));

    expect(excerpt).toHaveLength(MAX_EXCERPT_CHARS);
    expect(excerpt.endsWith("…")).toBe(true);
  });
});

describe("addEntry", () => {
  test("puts the newest first and drops the oldest past the limit", () => {
    const full = Array.from({ length: MAX_LOG_ENTRIES }, (_, i) => ({ ...entry, decidedAt: i }));

    const result = addEntry(full, { ...entry, decidedAt: 999 });

    expect(result).toHaveLength(MAX_LOG_ENTRIES);
    expect(result[0]?.decidedAt).toBe(999);
    expect(result.at(-1)?.decidedAt).toBe(MAX_LOG_ENTRIES - 2);
  });
});

describe("parseLog", () => {
  test("returns an empty log when nothing is stored", () => {
    expect(parseLog(undefined)).toEqual([]);
  });

  test("drops malformed entries", () => {
    expect(parseLog([entry, null, { ...entry, decision: "maybe" }])).toEqual([entry]);
  });
});
