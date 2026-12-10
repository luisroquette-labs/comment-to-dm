import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { graphBase, isInstagramLoginToken } from "./instagram";

describe("REGRESSÃO: apps novos da Meta só têm Unified Login", () => {
  it("routes Unified Login tokens to graph.facebook.com", () =>
    expect(graphBase("EAAGtoken", "")).toBe("https://graph.facebook.com/v24.0"));
  it("keeps Instagram Login tokens on graph.instagram.com", () => expect(isInstagramLoginToken("IGAAx")).toBe(true));
});

describe("graphBase", () => {
  it("defaults to the real Graph API", () => expect(graphBase("IGAAtoken", "")).toBe("https://graph.instagram.com/v24.0"));
  it("allows a local mock", () => expect(graphBase("", "http://localhost:4010/")).toBe("http://localhost:4010"));
  it.each(["https://evil.example", "http://localhost.evil.com", "http://127.0.0.1.evil.com:80"])(
    "refuses %s so the token never leaves for another host",
    (u) => expect(() => graphBase("", u)).toThrow(),
  );
});
