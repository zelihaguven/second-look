// The quick check, run by Chrome's built-in Gemini Nano (Prompt API). Nothing leaves the device.
// Runs in the side panel page, never in the service worker: the Prompt API is a document API.
import {
  buildQuickCheckPrompt,
  parseQuickCheck,
  prepareInput,
  QUICK_CHECK_SCHEMA,
  SYSTEM_PROMPT,
  type QuickCheckResult,
} from "./prompts";

/** `raw` is the fallback when the model did not return usable JSON twice in a row. */
export type QuickCheckOutcome = { readonly wasTruncated: boolean } & (
  | { readonly kind: "result"; readonly result: QuickCheckResult }
  | { readonly kind: "raw"; readonly rawText: string }
);

export class ModelUnavailableError extends Error {
  constructor() {
    super("Gemini Nano is not available in this browser.");
    this.name = "ModelUnavailableError";
  }
}

const MAX_ATTEMPTS = 2;

const MODEL_OPTIONS: LanguageModelCreateCoreOptions = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};

export async function getModelAvailability(): Promise<Availability> {
  if (!("LanguageModel" in self)) return "unavailable";
  return LanguageModel.availability(MODEL_OPTIONS);
}

/**
 * Call from a user click: Chrome only starts the model download after one.
 * `onDownloadProgress` receives 0..1. The check waits for the download to finish.
 */
export async function quickCheck(
  text: string,
  onDownloadProgress: (fraction: number) => void,
): Promise<QuickCheckOutcome> {
  if ((await getModelAvailability()) === "unavailable") throw new ModelUnavailableError();

  const { text: input, wasTruncated } = prepareInput(text);
  const session = await LanguageModel.create({
    ...MODEL_OPTIONS,
    initialPrompts: [{ role: "system", content: SYSTEM_PROMPT }],
    monitor: (monitor) => {
      monitor.addEventListener("downloadprogress", (event) => {
        onDownloadProgress(event.loaded);
      });
    },
  });

  try {
    let rawText = "";
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      rawText = await session.prompt(buildQuickCheckPrompt(input), {
        responseConstraint: QUICK_CHECK_SCHEMA,
      });
      const result = parseQuickCheck(rawText);
      if (result) return { kind: "result", result, wasTruncated };
    }
    return { kind: "raw", rawText, wasTruncated };
  } finally {
    session.destroy();
  }
}
