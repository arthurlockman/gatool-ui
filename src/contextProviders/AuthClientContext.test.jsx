import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthClient } from "./AuthClientContext";

describe("AuthClient request compatibility", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("loads event teams without AbortSignal.any or AbortSignal.timeout", async () => {
    vi.stubGlobal("AbortSignal", undefined);
    const response = { ok: true, status: 200 };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
    const client = new AuthClient(null, vi.fn());
    const caller = new AbortController();

    const result = await client.getNoAuth(
      "2026/teams?eventCode=TEST", "https://example.test/", 5000, undefined, caller.signal
    );

    expect(result).toBe(response);
    expect(fetch).toHaveBeenCalledWith(
      "https://example.test/2026/teams?eventCode=TEST",
      expect.objectContaining({ signal: expect.objectContaining({ aborted: false }) })
    );
    expect(client.operationsInProgress).toBe(0);
    caller.abort();
  });

  it.each([
    ["authenticated GET", (client) => client.get("resource")],
    ["PUT", (client) => client.put("resource", { value: 1 })],
    ["POST", (client) => client.post("resource", { value: 1 })],
    ["unauthenticated POST", (client) => client.postNoAuth("resource", { value: 1 })],
    ["DELETE", (client) => client.delete("resource")],
  ])("sends %s without the newer AbortSignal methods", async (_label, request) => {
    vi.stubGlobal("AbortSignal", undefined);
    vi.useFakeTimers();
    const response = { ok: true, status: 200, clone() { return this; } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));
    const client = new AuthClient(async () => "token", vi.fn());

    await expect(request(client)).resolves.toBe(response);
    expect(fetch).toHaveBeenCalledOnce();
    expect(client.operationsInProgress).toBe(0);
    vi.clearAllTimers();
  });

  it("keeps caller cancellation distinct from a timeout", async () => {
    vi.stubGlobal("AbortSignal", undefined);
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn((_url, { signal }) => new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason));
    })));
    const client = new AuthClient(null, vi.fn());
    const caller = new AbortController();
    const request = client.getNoAuth("teams", undefined, 5000, undefined, caller.signal);
    caller.abort();
    await expect(request).resolves.toMatchObject({ status: 0, _aborted: true });

    const timeoutRequest = client.getNoAuth("teams", undefined, 5000, undefined, new AbortController().signal);
    await vi.advanceTimersByTimeAsync(5000);
    await expect(timeoutRequest).resolves.toMatchObject({ status: 408 });
    expect(client.operationsInProgress).toBe(0);
  });

  it("cleans up a rejected shared GET without an unhandled rejection", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(null, { status: 403, statusText: "Forbidden" })
    ));
    const client = new AuthClient(null, vi.fn());
    const first = client.getNoAuth("2026/highscores");
    const second = client.getNoAuth("2026/highscores");

    await Promise.all([
      expect(first).rejects.toThrow("403"),
      expect(second).rejects.toThrow("403"),
    ]);
    expect(fetch).toHaveBeenCalledOnce();
    expect(client._inflight.size).toBe(0);
  });
});
