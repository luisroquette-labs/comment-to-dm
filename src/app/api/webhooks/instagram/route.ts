import { after } from "next/server";
import { verifyMetaSignature, safeEqual } from "@/lib/crypto";
import { getSettings, setSettings } from "@/lib/settings";
import { handleComment, retryPendingLeads, type CommentEvent } from "@/lib/leads";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const s = await getSettings();
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token") ?? "";
  const challenge = url.searchParams.get("hub.challenge") ?? "";
  if (mode === "subscribe" && s.webhook_verify_token && safeEqual(token, s.webhook_verify_token)) {
    await setSettings({ webhook_verified_at: new Date().toISOString() });
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("forbidden", { status: 403 });
}

type MetaChange = { field: string; value: { id?: string; text?: string; from?: { id: string; username?: string }; media?: { id: string } } };
type MetaPayload = { object?: string; entry?: { id: string; changes?: MetaChange[] }[] };

export async function POST(req: Request) {
  const raw = await req.text();
  const s = await getSettings();
  if (!verifyMetaSignature(raw, req.headers.get("x-hub-signature-256"), s.meta_app_secret ?? "")) {
    return new Response("invalid signature", { status: 401 });
  }
  const payload = JSON.parse(raw) as MetaPayload;
  const baseUrl = new URL(req.url).origin;
  const events: CommentEvent[] = [];
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const v = change.value;
      if (change.field !== "comments" || !v.id || !v.from?.id || !v.media?.id) continue;
      events.push({ igUserId: entry.id, commentId: v.id, mediaId: v.media.id, text: v.text ?? "", fromId: v.from.id, fromUsername: v.from.username });
    }
  }
  after(async () => {
    await setSettings({ webhook_last_received_at: new Date().toISOString() });
    for (const ev of events) {
      try {
        console.log("[comment]", ev.commentId, await handleComment(ev, baseUrl));
      } catch (err) {
        console.error("[comment] error", ev.commentId, (err as Error).message);
      }
    }
    await retryPendingLeads(baseUrl, 5).catch((err) => console.error("[retry]", (err as Error).message));
  });
  return new Response("ok", { status: 200 });
}
