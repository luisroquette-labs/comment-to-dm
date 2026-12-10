import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

describe("REGRESSÃO: páginas dinâmicas quebravam com cacheComponents", () => {
  it("next.config does not enable cacheComponents (dashboard and vault read the DB and cookies on every request)", () => {
    const cfg = readFileSync(path.resolve(__dirname, "../../next.config.ts"), "utf8");
    expect(cfg).not.toMatch(/cacheComponents\s*:\s*true/);
  });
});
