import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const loader = readFileSync("public/newrelic-loader.js", "utf8");

describe("New Relic browser compatibility", () => {
  it.each([
    ["iOS 12 Safari", "Mozilla/5.0 (iPad; CPU OS 12_5_8 like Mac OS X) Version/12.1.2 Mobile/15E148 Safari/604.1"],
    ["iOS 13 Chrome", "Mozilla/5.0 (iPhone; CPU iPhone OS 13_7 like Mac OS X) CriOS/120.0 Mobile/15E148 Safari/604.1"],
    ["desktop-mode Safari 14.0", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Version/14.0 Safari/605.1.15"],
  ])("skips monitoring for %s", (_label, userAgent) => {
    const write = vi.fn();
    const warn = vi.fn();
    runInNewContext(loader, { navigator: { userAgent }, document: { write }, console: { warn } });
    expect(write).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledOnce();
  });

  it.each([
    ["iOS 14.1 Safari", "Mozilla/5.0 (iPad; CPU OS 14_1 like Mac OS X) Version/14.0 Mobile/15E148 Safari/604.1"],
    ["Safari 17", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Version/17.0 Safari/605.1.15"],
    ["Chrome", "Mozilla/5.0 (X11; Linux x86_64) Chrome/120.0.0.0 Safari/537.36"],
  ])("loads monitoring before the app for %s", (_label, userAgent) => {
    const write = vi.fn();
    runInNewContext(loader, { navigator: { userAgent }, document: { write }, console });
    expect(write).toHaveBeenCalledWith('<script src="/newrelic.js"></script>');
  });
});
