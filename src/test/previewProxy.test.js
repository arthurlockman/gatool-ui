import { describe, expect, it } from "vitest";
import { isAllowedPreviewRequest } from "../../scripts/preview-proxy.mjs";

function request(url, method = "GET", headers = {}) {
  return { url, method, headers: { host: "192.168.0.10:4173", ...headers } };
}

describe("local preview API proxy", () => {
  it("allows anonymous event data and JSON batch queries", () => {
    expect(isAllowedPreviewRequest(request("/__gatool_api/ftc/v2/2026/events"))).toBe(true);
    expect(isAllowedPreviewRequest(request("/__gatool_api/ftc/v2/2026/highscores/league/USWA/USWA%2FAG"))).toBe(true);
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/2026/queryAwards", "POST", {
      origin: "http://192.168.0.10:4173",
      "content-type": "application/json",
    }))).toBe(true);
  });

  it("blocks credentials, authentication, writes and cross-origin requests", () => {
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/2026/events", "GET", { authorization: "Bearer token" }))).toBe(false);
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/2026/events", "GET", { cookie: "session=x" }))).toBe(false);
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/auth/refresh"))).toBe(false);
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/%61uth/refresh"))).toBe(false);
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/2026%2Fauth/refresh"))).toBe(false);
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/%2561uth/refresh"))).toBe(false);
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/2026/%2e%2e/auth/refresh"))).toBe(false);
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/%zz"))).toBe(false);
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/team/1", "PUT"))).toBe(false);
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/2026/queryAwards", "POST", { "content-type": "text/plain" }))).toBe(false);
    expect(isAllowedPreviewRequest(request("/__gatool_api/v3/2026/events", "GET", { origin: "https://other.example" }))).toBe(false);
    expect(isAllowedPreviewRequest(request("/__gatool_api/other/endpoint"))).toBe(false);
  });
});
