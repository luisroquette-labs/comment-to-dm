import { beforeEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

const store = new Map<string, string>();
let staleReads = 0;
const upsertCalls: { rows: { key: string; value: string }[]; opts: unknown }[] = [];
vi.mock("./db", () => ({
  db: () => ({
    from: () => ({
      select: async () => {
        if (staleReads > 0) {
          staleReads--;
          return { data: [], error: null };
        }
        return { data: [...store].map(([key, value]) => ({ key, value })), error: null };
      },
      upsert: async (rows: { key: string; value: string }[], opts?: { ignoreDuplicates?: boolean }) => {
        upsertCalls.push({ rows, opts });
        for (const r of rows) if (!(opts?.ignoreDuplicates && store.has(r.key))) store.set(r.key, r.value);
        return { error: null };
      },
    }),
  }),
}));

import { ensureGeneratedSecrets } from "./settings";

describe("REGRESSÃO: segredos do webhook eram sobrescritos", () => {
  beforeEach(() => {
    store.clear();
    upsertCalls.length = 0;
    staleReads = 0;
  });
  it("never overwrites an existing verify token, even if a stale read missed it", async () => {
    store.set("webhook_verify_token", "existing-token");
    store.set("webhook_signing_secret", "existing-secret");
    staleReads = 1;
    const s = await ensureGeneratedSecrets();
    expect(s.webhook_verify_token).toBe("existing-token");
    expect(store.get("webhook_verify_token")).toBe("existing-token");
    for (const c of upsertCalls) expect(c.opts).toMatchObject({ ignoreDuplicates: true });
  });
  it("generates both secrets when missing and returns what is stored", async () => {
    const s = await ensureGeneratedSecrets();
    expect(s.webhook_verify_token).toMatch(/^[0-9a-f]{32}$/);
    expect(s.webhook_signing_secret).toBe(store.get("webhook_signing_secret"));
  });
});
