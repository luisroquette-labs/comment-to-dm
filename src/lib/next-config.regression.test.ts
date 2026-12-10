import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";

describe("REGRESSÃO: páginas dinâmicas quebravam com cacheComponents", () => {
  it("next.config does not enable cacheComponents (dashboard and vault read the DB and cookies on every request)", () => {
    const cfg = readFileSync(path.resolve(__dirname, "../../next.config.ts"), "utf8");
    expect(cfg).not.toMatch(/cacheComponents/);
  });
});

describe("REGRESSÃO: cofre não pode ser pré-renderizado", () => {
  it("keeps force-dynamic on the vault page", () => {
    const page = readFileSync(path.resolve(__dirname, "../app/c/[slug]/page.tsx"), "utf8");
    expect(page).toMatch(/export const dynamic = "force-dynamic"/);
  });
});
