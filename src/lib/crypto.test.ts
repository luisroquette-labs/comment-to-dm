import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { hmacHex, render, verifyMetaSignature } from "./crypto";

describe("verifyMetaSignature", () => {
  const body = '{"object":"instagram"}';
  const good = "sha256=" + createHmac("sha256", "s3cret").update(body).digest("hex");
  it("accepts a valid signature", () => {
    expect(verifyMetaSignature(body, good, "s3cret")).toBe(true);
  });
  it("rejects wrong secret, missing header and tampered body", () => {
    expect(verifyMetaSignature(body, good, "other")).toBe(false);
    expect(verifyMetaSignature(body, null, "s3cret")).toBe(false);
    expect(verifyMetaSignature(body + " ", good, "s3cret")).toBe(false);
  });
});

describe("render", () => {
  it("fills placeholders and leaves unknown ones empty", () => {
    expect(render("Oi {name}, pegue: {link} {x}", { name: "Ana", link: "https://a.b" })).toBe("Oi Ana, pegue: https://a.b ");
  });
});

describe("hmacHex", () => {
  it("is deterministic", () => {
    expect(hmacHex("k", "v")).toBe(hmacHex("k", "v"));
  });
});
