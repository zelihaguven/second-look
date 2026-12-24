import { describe, expect, test } from "vitest";
import { locateClaims } from "./locate";
import type { Claim } from "./prompts";

const claim = (text: string): Claim => ({ text, type: "fact", risk: "high", why: "No source." });
const TEXT = "Notes improve recall by 43%.\n\nMost “top” schools require it.";

describe("locateClaims", () => {
  test("splits the text around a quote and loses nothing", () => {
    const { segments, unplaced } = locateClaims(TEXT, [claim("recall by 43%")]);

    expect(segments.map((s) => [s.kind, s.text])).toEqual([
      ["plain", "Notes improve "],
      ["claim", "recall by 43%"],
      ["plain", ".\n\nMost “top” schools require it."],
    ]);
    expect(unplaced).toEqual([]);
  });

  test("ignores case, whitespace, quote style and outer punctuation", () => {
    const { segments } = locateClaims(TEXT, [claim('"43%. most "top" schools…"')]);

    expect(segments[1]).toMatchObject({ kind: "claim", text: "43%.\n\nMost “top” schools" });
  });

  test("keeps reading order whatever order the claims come in", () => {
    const { segments } = locateClaims(TEXT, [claim("schools require it"), claim("recall")]);

    expect(segments.filter((s) => s.kind === "claim").map((s) => s.text)).toEqual([
      "recall",
      "schools require it",
    ]);
  });

  test("reports quotes that are missing, empty or overlapping", () => {
    const claims = [claim("recall by 43%"), claim("by 43%"), claim("not in the text"), claim("…")];

    const { segments, unplaced } = locateClaims(TEXT, claims);

    expect(unplaced).toEqual(claims.slice(1));
    expect(segments.map((s) => s.text).join("")).toBe(TEXT);
  });

  test("keeps positions right after characters that grow in lower case", () => {
    const { segments } = locateClaims("İİ İstanbul has 90 districts", [claim("90 districts")]);

    expect(segments[1]).toMatchObject({ text: "90 districts" });
  });
});
