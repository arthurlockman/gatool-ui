import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("API base URLs", () => {
  it("uses the same-origin proxy for all programs only when explicitly enabled", async () => {
    vi.stubEnv("VITE_LOCAL_API_PROXY", "true");
    vi.stubEnv("VITE_API_BASE", "https://other.example/v3/");
    const { apiBaseUrl } = await import("../contextProviders/apiBase");
    const { ftcBaseURL, fgBaseURL } = await import("./programConstants");
    expect(apiBaseUrl).toBe("/__gatool_api/v3/");
    expect(ftcBaseURL).toBe("/__gatool_api/ftc/v2/");
    expect(fgBaseURL).toBe("/__gatool_api/v3/firstglobal/");
  });

  it("preserves configured and default API URLs without the proxy", async () => {
    vi.stubEnv("VITE_LOCAL_API_PROXY", "false");
    vi.stubEnv("VITE_API_BASE", "https://other.example/v3/");
    const { apiBaseUrl } = await import("../contextProviders/apiBase");
    const { ftcBaseURL, fgBaseURL } = await import("./programConstants");
    expect(apiBaseUrl).toBe("https://other.example/v3/");
    expect(ftcBaseURL).toBe("https://api.gatool.org/ftc/v2/");
    expect(fgBaseURL).toBe("https://api.gatool.org/v3/firstglobal/");
  });
});
