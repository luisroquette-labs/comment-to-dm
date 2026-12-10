import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { graphBase } from "./instagram";

describe("graphBase", () => {
  it("defaults to the real Graph API", () => expect(graphBase("")).toBe("https://graph.instagram.com/v24.0"));
  it("allows a local mock", () => expect(graphBase("http://localhost:4010/")).toBe("http://localhost:4010"));
  it.each(["https://evil.example", "http://localhost.evil.com", "http://127.0.0.1.evil.com:80"])(
    "refuses %s so the token never leaves for another host",
    (u) => expect(() => graphBase(u)).toThrow(),
  );
});
