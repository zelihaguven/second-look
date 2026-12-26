import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

const REPLY = JSON.stringify({
  claims: [{ text: "43%", type: "number", risk: "high", why: "Check the figure." }],
});
const ignoreProgress = (): void => {};

/** Settles like the real API: never on its own, only when the signal aborts. */
const hangUntilAborted = (_input: string, options: { signal: AbortSignal }): Promise<string> =>
  new Promise((_resolve, reject) => {
    options.signal.addEventListener("abort", () => reject(options.signal.reason));
  });

function createFakeModel() {
  const prompt = vi.fn();
  prompt.mockResolvedValue(REPLY);
  const clone = { prompt, destroy: vi.fn() };
  const base = { clone: vi.fn(async () => clone), destroy: vi.fn() };
  return {
    prompt,
    clone,
    base,
    availability: vi.fn(async () => "available"),
    create: vi.fn(async (_options: LanguageModelCreateOptions) => base),
  };
}

let model: ReturnType<typeof createFakeModel>;
let ai: typeof import("./ai");

beforeEach(async () => {
  model = createFakeModel();
  vi.stubGlobal("self", globalThis);
  vi.stubGlobal("LanguageModel", model);
  vi.resetModules();
  ai = await import("./ai");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const check = (signal = new AbortController().signal) =>
  ai.quickCheck("Recall rose by 43%.", { signal, onDownloadProgress: ignoreProgress });

describe("quickCheck", () => {
  test("returns the claims and closes its own session, not the shared one", async () => {
    const outcome = await check();

    expect(outcome.claims).toHaveLength(1);
    expect(model.clone.destroy).toHaveBeenCalledOnce();
    expect(model.base.destroy).not.toHaveBeenCalled();
  });

  test("loads the model once for several checks", async () => {
    await check();
    await check();

    expect(model.create).toHaveBeenCalledOnce();
    expect(model.base.clone).toHaveBeenCalledTimes(2);
  });

  test("asks again when the first reply is not usable", async () => {
    model.prompt.mockResolvedValueOnce("not JSON");

    expect((await check()).claims).toHaveLength(1);
    expect(model.prompt).toHaveBeenCalledTimes(2);
  });

  test("stops the model when the check is cancelled, and keeps the shared session", async () => {
    model.prompt.mockImplementation(hangUntilAborted);
    const controller = new AbortController();

    const result = check(controller.signal);
    await vi.waitFor(() => expect(model.prompt).toHaveBeenCalled());
    controller.abort();

    await expect(result).rejects.toThrow();
    expect(model.clone.destroy).toHaveBeenCalledOnce();
    expect(model.base.destroy).not.toHaveBeenCalled();
  });

  test("does not start the model when cancelled while it loads", async () => {
    const controller = new AbortController();
    const result = check(controller.signal);
    controller.abort();

    await expect(result).rejects.toThrow();
    expect(model.prompt).not.toHaveBeenCalled();
  });

  test("gives up after the time limit and starts fresh next time", async () => {
    vi.useFakeTimers();
    model.prompt.mockImplementationOnce(hangUntilAborted);

    const result = expect(check()).rejects.toBeInstanceOf(ai.CheckTimeoutError);
    await vi.advanceTimersByTimeAsync(ai.CHECK_TIMEOUT_MS);
    await result;

    expect(model.base.destroy).toHaveBeenCalledOnce();
    await check();
    expect(model.create).toHaveBeenCalledTimes(2);
  });

  test("gives up on a load that hangs, and closes that session if it still arrives", async () => {
    vi.useFakeTimers();
    let finishLoading = (): void => {};
    model.create.mockImplementationOnce(
      () => new Promise((resolve) => (finishLoading = () => resolve(model.base))),
    );

    const result = expect(check()).rejects.toBeInstanceOf(ai.CheckTimeoutError);
    await vi.advanceTimersByTimeAsync(ai.CHECK_TIMEOUT_MS);
    await result;
    finishLoading();
    await vi.advanceTimersByTimeAsync(0);

    expect(model.base.destroy).toHaveBeenCalledOnce();
    await check();
    expect(model.create).toHaveBeenCalledTimes(2);
  });

  test("does not limit the time of a download", async () => {
    vi.useFakeTimers();
    model.availability.mockResolvedValue("downloadable");
    let finishLoading = (): void => {};
    model.create.mockImplementationOnce(
      () => new Promise((resolve) => (finishLoading = () => resolve(model.base))),
    );

    const result = check();
    await vi.advanceTimersByTimeAsync(ai.CHECK_TIMEOUT_MS * 10);
    finishLoading();

    expect((await result).claims).toHaveLength(1);
  });

  test("limits the loading that follows a download", async () => {
    vi.useFakeTimers();
    model.availability.mockResolvedValue("downloadable");
    const monitor = new EventTarget();
    model.create.mockImplementationOnce((options) => {
      options.monitor?.(monitor as CreateMonitor);
      return new Promise(() => {});
    });

    const result = expect(check()).rejects.toBeInstanceOf(ai.CheckTimeoutError);
    await vi.advanceTimersByTimeAsync(ai.CHECK_TIMEOUT_MS * 2);
    monitor.dispatchEvent(Object.assign(new Event("downloadprogress"), { loaded: 1 }));
    await vi.advanceTimersByTimeAsync(ai.CHECK_TIMEOUT_MS);

    await result;
  });

  test("loads the model again after it failed to load", async () => {
    model.create.mockRejectedValueOnce(new Error("crashed"));

    await expect(check()).rejects.toThrow("crashed");

    expect((await check()).claims).toHaveLength(1);
  });

  test("reports download progress to the latest check", async () => {
    const monitor = new EventTarget();
    let finishLoading = (): void => {};
    model.create.mockImplementationOnce((options) => {
      options.monitor?.(monitor as CreateMonitor);
      return new Promise((resolve) => {
        finishLoading = () => resolve(model.base);
      });
    });
    const { signal } = new AbortController();
    const older = vi.fn();
    const latest = vi.fn();

    const checks = [older, latest].map((onDownloadProgress) =>
      ai.quickCheck("Text", { signal, onDownloadProgress }),
    );
    await vi.waitFor(() => expect(model.create).toHaveBeenCalled());
    await Promise.resolve();
    monitor.dispatchEvent(Object.assign(new Event("downloadprogress"), { loaded: 0.4 }));
    finishLoading();
    await Promise.all(checks);

    expect(latest).toHaveBeenCalledWith(0.4);
    expect(older).not.toHaveBeenCalled();
    expect(model.create).toHaveBeenCalledOnce();
  });
});

describe("prepareModel", () => {
  test("loads a downloaded model so the next check reuses it", async () => {
    await ai.prepareModel();
    await check();

    expect(model.create).toHaveBeenCalledOnce();
  });

  test.each(["unavailable", "downloadable", "downloading"])(
    "never starts a download by itself: %s",
    async (availability) => {
      model.availability.mockResolvedValue(availability);

      await ai.prepareModel();

      expect(model.create).not.toHaveBeenCalled();
    },
  );
});
