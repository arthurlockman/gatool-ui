import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useDarkMode } from "./useDarkMode";

vi.mock("./UsePersistentState", () => ({
  usePersistentState: (_key, defaultValue) => [defaultValue, vi.fn()],
}));

describe("useDarkMode media query compatibility", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute("data-bs-theme");
  });

  it("uses legacy listeners on older Safari and follows theme changes", () => {
    const mq = { matches: false, addListener: vi.fn(), removeListener: vi.fn() };
    vi.stubGlobal("matchMedia", vi.fn(() => mq));

    const { result, unmount } = renderHook(() => useDarkMode());
    const listener = mq.addListener.mock.calls[0][0];
    expect(result.current.appearanceDark).toBe(false);
    act(() => {
      mq.matches = true;
      listener();
    });
    expect(result.current.appearanceDark).toBe(true);
    expect(document.documentElement).toHaveAttribute("data-bs-theme", "dark");

    unmount();
    expect(mq.removeListener).toHaveBeenCalledWith(listener);
  });

  it("continues using modern change listeners when available", () => {
    const mq = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal("matchMedia", vi.fn(() => mq));

    const { result, unmount } = renderHook(() => useDarkMode());
    const listener = mq.addEventListener.mock.calls[0][1];
    expect(result.current.appearanceDark).toBe(true);
    expect(mq.addEventListener).toHaveBeenCalledWith("change", listener);
    unmount();
    expect(mq.removeEventListener).toHaveBeenCalledWith("change", listener);
  });
});
