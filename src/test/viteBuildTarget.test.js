import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Vite iOS build target", () => {
  it.each([
    ["Cloudflare beta", "1", "beta"],
    ["Cloudflare production", "1", "main"],
    ["local build", "", ""],
  ])("supports iOS 12 for %s", async (_label, pages, branch) => {
    vi.stubEnv("CF_PAGES", pages);
    vi.stubEnv("CF_PAGES_BRANCH", branch);
    const { default: config } = await import("../../vite.config.js");
    expect(config.build.target).toContain("ios12");
  });
});
