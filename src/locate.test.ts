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

  test("places a quote that skips a line, with the skipped line", () => {
    // Text 5 in test-cases, with the quote Gemini Nano returned for it.
    const code =
      'use the push method:\n\nfruits = ["apple", "banana"]\nfruits.push("cherry")\nprint(fruits)';

    const { segments, unplaced } = locateClaims(code, [
      claim('push method: fruits.push("cherry")'),
    ]);

    expect(segments[1]).toMatchObject({ kind: "claim", text: code.slice(8, -14) });
    expect(segments.map((s) => s.text).join("")).toBe(code);
    expect(unplaced).toEqual([]);
  });

  test("does not place a quote that skips more than it keeps", () => {
    const claims = [claim("notes recall schools it")];

    expect(locateClaims(TEXT, claims).unplaced).toEqual(claims);
  });

  test.each([
    ["recall rose by 43%", "recall rose by 37%"],
    ["according to a 2021 report", "according to a 2019 study"],
    ["Output grew by 3.5 percent", "Output grew by 3 percent"],
    ["It sold 1,200 copies in total", "It sold 1 copies in total"],
    ["Keep a notebook right here", "a note here"],
    ["Water boils at 90 degrees at sea level. High up it is below 100 degrees.", "boils at 100 degrees"],
  ])("does not place a reworded quote: %s / %s", (text, quote) => {
    const claims = [claim(quote)];

    expect(locateClaims(text, claims).unplaced).toEqual(claims);
  });

  test.each([
    [
      "The data is old. In 2020 the unemployment rate hit 14.7% in April.",
      "The rate hit 14.7% in April",
      "the unemployment rate hit 14.7% in April",
    ],
    [
      "Water boils at 100 °C at sea level. Up high, water boils at a much lower point.",
      "water boils at a lower point",
      "water boils at a much lower point",
    ],
  ])("finds the right place when the first words also appear earlier: %s", (text, quote, place) => {
    const { segments } = locateClaims(text, [claim(quote)]);

    expect(segments[1]).toMatchObject({ kind: "claim", text: place });
  });

  test.each(["Notes ... recall by 43%", "Notes… recall by 43%"])(
    "reads dots in a quote as skipped words: %s",
    (quote) => {
      const { segments } = locateClaims(TEXT, [claim(quote)]);

      expect(segments[0]).toMatchObject({ kind: "claim", text: "Notes improve recall by 43%" });
    },
  );

  test("never leaves a changed figure sharp when the quoted one comes later", () => {
    const text = "Recall rose by 37% in 2019. Only 43% of pupils took part.";

    const { segments } = locateClaims(text, [claim("Recall rose by 43%")]);

    expect(segments[0]).toMatchObject({ kind: "claim", text: "Recall rose by 37% in 2019. Only 43%" });
  });

  test("does not place part of a quote over an earlier claim", () => {
    const claims = [claim("recall by 43%"), claim("notes recall by 43%")];

    expect(locateClaims(TEXT, claims).unplaced).toEqual(claims.slice(1));
  });

  test("places full quotes before partial ones", () => {
    const partial = claim("notes recall by 43%");
    const full = claim("recall by 43%");

    const { segments, unplaced } = locateClaims(TEXT, [partial, full]);

    expect(segments[1]).toMatchObject({ kind: "claim", claim: full });
    expect(unplaced).toEqual([partial]);
  });

  test("stays fast when the model repeats itself", () => {
    const text = "the cat sat ".repeat(500);
    const claims = [
      claim("the cat sat ".repeat(3000)),
      claim(`${text.slice(0, 5900)} dog`),
      claim("cat cat the"),
    ];

    const startedAt = performance.now();
    const { unplaced } = locateClaims(text, claims);

    expect(performance.now() - startedAt).toBeLessThan(500);
    expect(unplaced).toEqual(claims);
  });
});
