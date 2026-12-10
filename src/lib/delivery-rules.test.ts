import { describe, expect, it, vi } from "vitest";
import { failureOutcome, retryWrite } from "./delivery-rules";

describe("REGRESSÃO: reply_fail só em falha terminal", () => {
  const day = 24 * 60 * 60 * 1000;
  const now = Date.parse("2026-12-10T12:00:00Z");
  it("transient first failure keeps retrying and does NOT post the public failure reply", () => {
    expect(failureOutcome({ attempts: 1, createdAt: new Date(now - 60_000).toISOString(), now })).toEqual({ status: "commented", postFailReply: false });
  });
  it("expired window is terminal and posts the failure reply", () => {
    expect(failureOutcome({ attempts: 3, createdAt: new Date(now - 8 * day).toISOString(), now })).toEqual({ status: "failed", postFailReply: true });
  });
  it("max attempts is terminal", () => {
    expect(failureOutcome({ attempts: 30, createdAt: new Date(now - day).toISOString(), now })).toEqual({ status: "failed", postFailReply: true });
  });
});

describe("REGRESSÃO: gravação de 'delivered' é verificada e repetida", () => {
  it("retries a failing write until it succeeds", async () => {
    const write = vi.fn().mockResolvedValueOnce({ error: { message: "timeout" } }).mockResolvedValueOnce({ error: null });
    await expect(retryWrite(write, 3, 0)).resolves.toBe(true);
    expect(write).toHaveBeenCalledTimes(2);
  });
  it("returns false after exhausting attempts", async () => {
    const write = vi.fn().mockResolvedValue({ error: { message: "down" } });
    await expect(retryWrite(write, 3, 0)).resolves.toBe(false);
    expect(write).toHaveBeenCalledTimes(3);
  });
});

describe("REGRESSÃO: erro permanente da Meta ficava dias sem resposta", () => {
  const now = Date.parse("2026-12-10T12:00:00Z");
  const createdAt = new Date(now - 60_000).toISOString();
  it("551 (person cannot receive messages) fails at once and posts the failure reply", () => {
    expect(failureOutcome({ attempts: 1, createdAt, now, code: 551 })).toEqual({ status: "failed", postFailReply: true });
  });
  it("10/2534022 (private-reply window closed) fails at once", () => {
    expect(failureOutcome({ attempts: 1, createdAt, now, code: 10, subcode: 2534022 })).toEqual({ status: "failed", postFailReply: true });
  });
  it("plain code 10 (permission) and 190 (token) keep retrying: the account must be fixed, not the lead", () => {
    expect(failureOutcome({ attempts: 1, createdAt, now, code: 10 }).status).toBe("commented");
    expect(failureOutcome({ attempts: 1, createdAt, now, code: 190 }).status).toBe("commented");
  });
});
