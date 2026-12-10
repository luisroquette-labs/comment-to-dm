import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { getMe, listMedia, subscribeApp } from "./instagram";

const calls: string[] = [];
function stub(body: unknown) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    calls.push(url);
    return new Response(JSON.stringify(body), { status: 200 });
  }));
}
afterEach(() => {
  calls.length = 0;
  vi.unstubAllGlobals();
});

describe("Unified Login routing (tokens that do not start with IG)", () => {
  it("getMe reads the shared Instagram account", async () => {
    stub({ data: [{ id: "1784", username: "creator" }] });
    expect(await getMe("EAAx")).toEqual({ ok: true, data: { user_id: "1784", username: "creator" } });
    expect(calls[0]).toBe("https://graph.facebook.com/v24.0/me/assigned_instagram_accounts?fields=id,username");
  });
  it("getMe refuses a token that shares several accounts", async () => {
    stub({ data: [{ id: "1", username: "a" }, { id: "2", username: "b" }] });
    const r = await getMe("EAAx");
    expect(r.ok).toBe(false);
  });
  it("subscribe and media use the account id, and refuse an empty id", async () => {
    stub({ success: true, data: [] });
    await subscribeApp("EAAx", "1784");
    await listMedia("EAAx", "1784");
    expect(calls[0]).toBe("https://graph.facebook.com/v24.0/1784/subscribed_apps?subscribed_fields=comments");
    expect(calls[1]).toMatch(/^https:\/\/graph\.facebook\.com\/v24\.0\/1784\/media\?/);
    expect((await subscribeApp("EAAx", "")).ok).toBe(false);
    expect(calls).toHaveLength(2);
  });
  it("Instagram Login tokens keep using /me on graph.instagram.com", async () => {
    stub({ success: true });
    await subscribeApp("IGAAx", "");
    expect(calls[0]).toBe("https://graph.instagram.com/v24.0/me/subscribed_apps?subscribed_fields=comments");
  });
});
