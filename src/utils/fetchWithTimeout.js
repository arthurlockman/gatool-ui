/**
 * Fetch with a timeout and optional caller cancellation. Use native signals
 * when available so they also cover response-body consumption.
 */
export async function fetchWithTimeout(url, { signal, ...options } = {}, timeout = 30000) {
  if (
    typeof AbortSignal !== "undefined" &&
    typeof AbortSignal.timeout === "function" &&
    (!signal || typeof AbortSignal.any === "function")
  ) {
    const timeoutSignal = AbortSignal.timeout(timeout);
    return fetch(url, {
      ...options,
      signal: signal ? AbortSignal.any([timeoutSignal, signal]) : timeoutSignal,
    });
  }

  // Older Safari lacks one or both static methods.
  const controller = new AbortController();
  const cleanup = () => {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abortFromCaller);
  };
  const abortFromCaller = () => {
    controller.abort(signal.reason);
    cleanup();
  };
  const timer = setTimeout(() => {
    controller.abort(new DOMException("The operation timed out.", "TimeoutError"));
    cleanup();
  }, timeout);

  if (signal?.aborted) {
    abortFromCaller();
  } else {
    signal?.addEventListener("abort", abortFromCaller, { once: true });
  }

  try {
    // Keep cancellation active after headers arrive, while the body is read.
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    cleanup();
    throw error;
  }
}
