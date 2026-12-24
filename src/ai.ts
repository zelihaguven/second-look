// The quick check, run by Chrome's built-in Gemini Nano (Prompt API). Nothing leaves the device.
// Runs in the side panel page, never in the service worker: the Prompt API is a document API.
import {
  buildQuickCheckPrompt,
  parseQuickCheck,
  prepareInput,
  QUICK_CHECK_SCHEMA,
  SYSTEM_PROMPT,
  type Claim,
} from "./prompts";

export interface QuickCheckOutcome {
  readonly claims: readonly Claim[];
  readonly wasTruncated: boolean;
}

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
 * If the model is not downloaded yet, call this from a user click: Chrome requires one to start.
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
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      const reply = await session.prompt(buildQuickCheckPrompt(input), {
        responseConstraint: QUICK_CHECK_SCHEMA,
      });
      const claims = parseQuickCheck(reply);
      if (claims) return { claims, wasTruncated };
    }
    throw new Error("The model did not return usable JSON.");
  } finally {
    session.destroy();
  }
}
