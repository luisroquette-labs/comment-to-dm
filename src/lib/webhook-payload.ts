import type { CommentEvent } from "./leads";

type MetaChange = {
  field: string;
  value: { id?: string; comment_id?: string; text?: string; from?: { id: string; username?: string }; media?: { id: string } };
};
export type MetaPayload = { object?: string; entry?: ({ id: string; changes?: MetaChange[] } & Partial<MetaChange>)[] };

export function extractCommentEvents(payload: unknown): CommentEvent[] {
  const events: CommentEvent[] = [];
  for (const entry of (payload as MetaPayload).entry ?? []) {
    const changes = entry.changes ?? (entry.field && entry.value ? [{ field: entry.field, value: entry.value }] : []);
    for (const change of changes) {
      const v = change.value;
      const commentId = v.id ?? v.comment_id;
      if (change.field !== "comments" || !commentId || !v.from?.id || !v.media?.id) continue;
      events.push({ igUserId: entry.id, commentId, mediaId: v.media.id, text: v.text ?? "", fromId: v.from.id, fromUsername: v.from.username });
    }
  }
  return events;
}

// One write per minute at most, so a flood of unsigned requests cannot hammer the settings row.
export function shouldRecordRejection(lastRejectedAt: string | undefined, now = Date.now()): boolean {
  return !lastRejectedAt || now - new Date(lastRejectedAt).getTime() > 60_000;
}
