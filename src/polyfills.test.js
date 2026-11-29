import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("older iPad browser support", () => {
  it("renders live-wiki markdown without native Array.at", () => {
    const script = `
      delete Array.prototype.at;
      await import('./src/polyfills.js');
      const { marked } = await import('marked');
      const html = marked.parse('# Help\\n\\n- First\\n- Second');
      if (!html.includes('<li>Second</li>')) throw new Error('Help rendering failed');
    `;
    expect(() => execFileSync(process.execPath, ["--input-type=module", "-e", script])).not.toThrow();
  });

  it("supports older iOS APIs used by event data and editing", () => {
    const script = `
      delete Object.fromEntries;
      delete Promise.allSettled;
      delete String.prototype.replaceAll;
      await import('./src/polyfills.js');
      const results = await Promise.allSettled([Promise.resolve(1), Promise.reject('failed')]);
      if (Object.fromEntries([['team', 190]]).team !== 190 ||
          results[1].status !== 'rejected' || 'a b'.replaceAll(' ', '-') !== 'a-b') {
        throw new Error('Older iOS APIs failed');
      }
    `;
    expect(() => execFileSync(process.execPath, ["--input-type=module", "-e", script])).not.toThrow();
  });
});
