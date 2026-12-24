// A fixed example that works without the model. The text, the study and the figures are made up.
import type { QuickCheckOutcome } from "./ai";

export const EXAMPLE_TEXT =
  "Taking notes by hand improves recall by 43% (Harlow & Reyes, 2019). Most universities now require it in first-year courses. Reviewing your notes within a day helps you remember them.";

export const EXAMPLE_OUTCOME: QuickCheckOutcome = {
  wasTruncated: false,
  claims: [
    {
      text: "improves recall by 43% (Harlow & Reyes, 2019)",
      type: "citation",
      risk: "high",
      why: "This paper may not exist.",
    },
    {
      text: "Most universities now require it",
      type: "fact",
      risk: "medium",
      why: "Nothing here backs up “most”.",
    },
  ],
};
