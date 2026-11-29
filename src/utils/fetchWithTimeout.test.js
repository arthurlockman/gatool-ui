import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchWithTimeout } from "./fetchWithTimeout";

describe("fetchWithTimeout", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("works without newer AbortSignal methods and keeps the response cancellable", async () => {
    vi.stubGlobal("AbortSignal", undefined);
    const caller = new AbortController();
    const removeListener = vi.spyOn(caller.signal, "removeEventListener");
    const response = { ok: true };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
    vi.useFakeTimers();

    await expect(fetchWithTimeout("/teams", { signal: caller.signal, headers: { test: "value" } }, 5000))
      .resolves.toBe(response);
    expect(fetch).toHaveBeenCalledWith("/teams", expect.objectContaining({
      headers: { test: "value" },
      signal: expect.objectContaining({ aborted: false }),
    }));
    const requestSignal = fetch.mock.calls[0][1].signal;
    caller.abort();
    expect(requestSignal.aborted).toBe(true);
    expect(removeListener).toHaveBeenCalledWith("abort", expect.any(Function));
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps the timeout active after response headers for body consumption", async () => {
    vi.stubGlobal("AbortSignal", undefined);
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));

    await fetchWithTimeout("/teams", {}, 5000);
    const requestSignal = fetch.mock.calls[0][1].signal;
    await vi.advanceTimersByTimeAsync(5000);
    expect(requestSignal.aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("aborts pending requests on timeout and releases the caller listener", async () => {
    vi.stubGlobal("AbortSignal", undefined);
    vi.useFakeTimers();
    const caller = new AbortController();
    const removeListener = vi.spyOn(caller.signal, "removeEventListener");
    vi.stubGlobal("fetch", vi.fn((_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason));
    })));

    const request = fetchWithTimeout("/teams", { signal: caller.signal }, 5000);
    const rejection = expect(request).rejects.toMatchObject({ name: "TimeoutError" });
    await vi.advanceTimersByTimeAsync(5000);
    await rejection;
    expect(removeListener).toHaveBeenCalledWith("abort", expect.any(Function));
    expect(vi.getTimerCount()).toBe(0);
  });

  it("forwards caller cancellation, including an already-aborted signal", async () => {
    vi.stubGlobal("AbortSignal", undefined);
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url, { signal }) => new Promise((_resolve, reject) => {
      if (signal.aborted) reject(signal.reason);
      else signal.addEventListener("abort", () => reject(signal.reason));
    })));

    const caller = new AbortController();
    const request = fetchWithTimeout("/teams", { signal: caller.signal }, 5000);
    const rejection = expect(request).rejects.toMatchObject({ name: "AbortError" });
    caller.abort();
    await rejection;
    await expect(fetchWithTimeout("/teams", { signal: caller.signal }, 5000))
      .rejects.toMatchObject({ name: "AbortError" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("propagates network errors and clears the timer", async () => {
    vi.stubGlobal("AbortSignal", undefined);
    vi.useFakeTimers();
    const error = new TypeError("Failed to fetch");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(error));
    await expect(fetchWithTimeout("/teams")).rejects.toBe(error);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("falls back when timeout exists but signal combination is unavailable", async () => {
    vi.stubGlobal("AbortSignal", { timeout: vi.fn() });
    vi.useFakeTimers();
    const caller = new AbortController();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
    await fetchWithTimeout("/teams", { signal: caller.signal });
    expect(AbortSignal.timeout).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledWith("/teams", expect.objectContaining({
      signal: expect.objectContaining({ aborted: false }),
    }));
    caller.abort();
  });
});
