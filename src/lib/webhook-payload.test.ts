import { describe, expect, it } from "vitest";
import { extractCommentEvents } from "./webhook-payload";

const from = { id: "u1", username: "fan" };
const media = { id: "m1", media_product_type: "FEED" };

describe("REGRESSÃO: comentários do Unified Login eram descartados", () => {
  it("reads comment_id (Unified Login / Facebook Login for Business shape)", () => {
    const ev = extractCommentEvents({ entry: [{ id: "ig1", changes: [{ field: "comments", value: { comment_id: "c1", text: "eu quero", from, media } }] }] });
    expect(ev).toEqual([{ igUserId: "ig1", commentId: "c1", mediaId: "m1", text: "eu quero", fromId: "u1", fromUsername: "fan" }]);
  });
  it("reads field/value placed directly on the entry (Business Login doc example)", () => {
    const ev = extractCommentEvents({ entry: [{ id: "ig1", field: "comments", value: { id: "c2", text: "eu quero", from, media } }] });
    expect(ev.map((e) => e.commentId)).toEqual(["c2"]);
  });
  it("still reads the Instagram Login shape and ignores other fields", () => {
    const ev = extractCommentEvents({
      entry: [{ id: "ig1", changes: [
        { field: "comments", value: { id: "c3", text: "x", from, media } },
        { field: "live_comments", value: { id: "c4", text: "x", from, media } },
      ] }],
    });
    expect(ev.map((e) => e.commentId)).toEqual(["c3"]);
  });
});
