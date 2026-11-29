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
});
