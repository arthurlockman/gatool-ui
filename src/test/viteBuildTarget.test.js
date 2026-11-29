import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Vite iOS build target", () => {
  it.each([
    ["Cloudflare beta", "1", "beta", "", "ios12"],
    ["Cloudflare production", "1", "main", "", "ios14"],
    ["another Cloudflare branch", "1", "feature", "", "ios14"],
    ["local beta-like environment", "", "beta", "", "ios14"],
    ["explicit local experiment", "", "", "true", "ios12"],
  ])("selects %s", async (_label, pages, branch, experimental, target) => {
    vi.stubEnv("CF_PAGES", pages);
    vi.stubEnv("CF_PAGES_BRANCH", branch);
    vi.stubEnv("GATOOL_EXPERIMENTAL_IOS12", experimental);
    const { default: config } = await import("../../vite.config.js");
    expect(config.build.target.at(-1)).toBe(target);
  });
});
