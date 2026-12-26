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

export interface QuickCheckOptions {
  /** Stops the check, for example when the reader selects another text. */
  readonly signal: AbortSignal;
  /** Receives 0..1 while Chrome downloads the model. */
  readonly onDownloadProgress: (fraction: number) => void;
}

export class ModelUnavailableError extends Error {
  constructor() {
    super("Gemini Nano is not available in this browser.");
    this.name = "ModelUnavailableError";
  }
}

export class CheckTimeoutError extends Error {
  constructor() {
    super("The model took too long.");
    this.name = "CheckTimeoutError";
  }
}

const MAX_ATTEMPTS = 2;

/** Checks took 4 to 15 seconds on an Apple silicon Mac. This leaves room for slower machines. */
export const CHECK_TIMEOUT_MS = 90_000;

const MODEL_OPTIONS: LanguageModelCreateCoreOptions = {
  expectedInputs: [{ type: "text", languages: ["en"] }],
  expectedOutputs: [{ type: "text", languages: ["en"] }],
};

export async function getModelAvailability(): Promise<Availability> {
  if (!("LanguageModel" in self)) return "unavailable";
  return LanguageModel.availability(MODEL_OPTIONS);
}

/**
 * One session with the system prompt, kept while the panel is open. Each check runs on a clone,
 * so Chrome does not have to load the model and read the prompt again.
 */
let baseSession: Promise<LanguageModel> | null = null;
/** The download belongs to the shared session, its progress to whichever check is waiting. */
let reportProgress: ((fraction: number) => void) | null = null;

function getBaseSession(): Promise<LanguageModel> {
  if (baseSession) return baseSession;
  const session = LanguageModel.create({
    ...MODEL_OPTIONS,
    initialPrompts: [{ role: "system", content: SYSTEM_PROMPT }],
    monitor: (monitor) => {
      monitor.addEventListener("downloadprogress", (event) => {
        reportProgress?.(event.loaded);
      });
    },
  });
  baseSession = session;
  session.catch(() => {
    if (baseSession === session) baseSession = null;
  });
  return session;
}

/** Also closes a session that is still loading, once it arrives. */
function dropBaseSession(session: Promise<LanguageModel>): void {
  if (baseSession === session) baseSession = null;
  session.then((loaded) => loaded.destroy()).catch(() => undefined);
}

function rejectOnAbort(signal: AbortSignal): Promise<never> {
  return new Promise((_resolve, reject) => {
    if (signal.aborted) reject(signal.reason);
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  });
}

/** Loads the model before it is needed. Never starts a download: that is the reader's choice. */
export async function prepareModel(): Promise<void> {
  if ((await getModelAvailability()) === "available") await getBaseSession();
}

async function askModel(
  base: LanguageModel,
  input: string,
  signal: AbortSignal,
): Promise<readonly Claim[]> {
  const session = await base.clone({ signal });
  try {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      const reply = await session.prompt(buildQuickCheckPrompt(input), {
        responseConstraint: QUICK_CHECK_SCHEMA,
        signal,
      });
      const claims = parseQuickCheck(reply);
      if (claims) return claims;
    }
    throw new Error("The model did not return usable JSON.");
  } finally {
    session.destroy();
  }
}

/**
 * If the model is not downloaded yet, call this from a user click: Chrome requires one to start.
 * The check waits for the download to finish. Loading and checking each have a time limit,
 * a download has none: the limit on loading starts when the download is done.
 */
export async function quickCheck(
  text: string,
  { signal, onDownloadProgress }: QuickCheckOptions,
): Promise<QuickCheckOutcome> {
  const availability = await getModelAvailability();
  if (availability === "unavailable") throw new ModelUnavailableError();
  signal.throwIfAborted();

  const { text: input, wasTruncated } = prepareInput(text);
  const timeout = new AbortController();
  const startTimer = () => setTimeout(() => timeout.abort(), CHECK_TIMEOUT_MS);
  const stop = AbortSignal.any([signal, timeout.signal]);
  let timer = availability === "available" ? startTimer() : undefined;

  reportProgress = (fraction) => {
    onDownloadProgress(fraction);
    if (fraction >= 1) timer ??= startTimer();
  };
  const session = getBaseSession();
  try {
    const base = await Promise.race([session, rejectOnAbort(stop)]);
    clearTimeout(timer);
    timer = startTimer();
    return { claims: await askModel(base, input, stop), wasTruncated };
  } catch (error: unknown) {
    // A cancelled check says nothing about the session. After any other failure, start fresh.
    if (!signal.aborted) dropBaseSession(session);
    throw timeout.signal.aborted ? new CheckTimeoutError() : error;
  } finally {
    clearTimeout(timer);
  }
}
