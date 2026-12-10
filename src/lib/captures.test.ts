import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { validateCapture } from "./captures";

const base = { name: "Ana Souza", email: "Ana@Example.com ", whatsapp: "+55 (11) 98888-7777", consent: true };

describe("validateCapture", () => {
  it("accepts and normalizes valid input", () => {
    const r = validateCapture({ ...base, l: "123e4567-e89b-12d3-a456-426614174000", utm: { utm_source: "ig", evil: "x" } });
    expect(r).toEqual({
      ok: true,
      value: { name: "Ana Souza", email: "ana@example.com", whatsapp: "+5511988887777", leadId: "123e4567-e89b-12d3-a456-426614174000", utm: { utm_source: "ig" } },
    });
  });
  it("rejects missing consent, bad email, short phone, short name", () => {
    expect(validateCapture({ ...base, consent: false })).toEqual({ ok: false, error: "consent" });
    expect(validateCapture({ ...base, email: "ana@" })).toEqual({ ok: false, error: "email" });
    expect(validateCapture({ ...base, whatsapp: "1234" })).toEqual({ ok: false, error: "whatsapp" });
    expect(validateCapture({ ...base, name: "A" })).toEqual({ ok: false, error: "name" });
  });
  it("drops an invalid lead id instead of failing", () => {
    const r = validateCapture({ ...base, l: "not-a-uuid" });
    expect(r.ok && r.value.leadId).toBe(null);
  });
});

describe("campanha sem WhatsApp", () => {
  const base = { name: "Ana", email: "ana@example.com", consent: true };
  it("accepts a capture without WhatsApp when the campaign does not ask for it", () => {
    expect(validateCapture(base, false)).toMatchObject({ ok: true, value: { whatsapp: "" } });
  });
  it("still requires WhatsApp by default", () => {
    expect(validateCapture(base)).toEqual({ ok: false, error: "whatsapp" });
  });
});
