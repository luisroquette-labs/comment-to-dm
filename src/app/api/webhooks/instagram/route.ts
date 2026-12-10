import { after } from "next/server";
import { verifyMetaSignature, safeEqual } from "@/lib/crypto";
import { getSettings, setSettings } from "@/lib/settings";
import { handleComment, retryPendingLeads } from "@/lib/leads";
import { extractCommentEvents, shouldRecordRejection } from "@/lib/webhook-payload";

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

export async function POST(req: Request) {
  const raw = await req.text();
  const s = await getSettings();
  if (!verifyMetaSignature(raw, req.headers.get("x-hub-signature-256"), s.meta_app_secret ?? "")) {
    if (shouldRecordRejection(s.webhook_last_rejected_at)) {
      after(() => setSettings({ webhook_last_rejected_at: new Date().toISOString() }).catch(() => {}));
    }
    return new Response("invalid signature", { status: 401 });
  }
  const baseUrl = new URL(req.url).origin;
  const events = extractCommentEvents(JSON.parse(raw));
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
