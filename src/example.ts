// A practice round with a fixed answer. It works without the model and is never logged.
// The text, the study and the figures are made up.
import type { QuickCheckOutcome } from "./ai";

export const EXAMPLE_TEXT =
  "Taking notes by hand improves recall by 43% (Harlow & Reyes, 2019). Most universities now require it in first-year courses. Reviewing your notes within a day also helps you remember them.";

export const EXAMPLE_OUTCOME: QuickCheckOutcome = {
  kind: "result",
  wasTruncated: false,
  result: {
    summary: "",
    claims: [
      {
        text: "improves recall by 43% (Harlow & Reyes, 2019)",
        type: "citation",
        risk: "high",
        why: "An exact figure tied to one paper. The paper may not exist.",
        verify: "Search the authors and year on Google Scholar.",
      },
      {
        text: "Most universities now require it",
        type: "fact",
        risk: "medium",
        why: "A broad claim with no source.",
        verify: "Look for one university policy that says so.",
      },
      {
        text: "Reviewing your notes within a day helps",
        type: "advice",
        risk: "low",
        why: "Common study advice, but no source is given.",
        verify: "Check a study-skills guide.",
      },
    ],
  },
};
