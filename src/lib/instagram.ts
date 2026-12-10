import "server-only";

// INSTAGRAM_GRAPH_URL exists only to point end-to-end tests at a local mock Graph API.
export function graphBase(override = process.env.INSTAGRAM_GRAPH_URL): string {
  if (!override) return "https://graph.instagram.com/v24.0";
  if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(override)) {
    throw new Error("INSTAGRAM_GRAPH_URL may only point at localhost");
  }
  return override.replace(/\/$/, "");
}

export type GraphResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string; code?: number };

async function call<T>(path: string, token: string, init?: RequestInit): Promise<GraphResult<T>> {
  try {
    const res = await fetch(`${graphBase()}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.error) {
      const e = body.error ?? {};
      return { ok: false, status: res.status, code: e.code, error: `${e.code ?? res.status}: ${e.message ?? "unknown error"}` };
    }
    return { ok: true, data: body as T };
  } catch (err) {
    return { ok: false, status: 0, error: `network: ${(err as Error).message}` };
  }
}

export function getMe(token: string) {
  return call<{ user_id: string; username: string }>("/me?fields=user_id,username", token);
}

export function subscribeApp(token: string) {
  return call<{ success: boolean }>("/me/subscribed_apps?subscribed_fields=comments", token, { method: "POST" });
}

export type Media = { id: string; caption?: string; permalink: string; thumbnail_url?: string; media_url?: string; media_type: string; timestamp: string };

export function listMedia(token: string) {
  return call<{ data: Media[] }>("/me/media?fields=id,caption,permalink,thumbnail_url,media_url,media_type,timestamp&limit=24", token);
}

export function sendPrivateReply(token: string, igUserId: string, commentId: string, text: string) {
  return call<{ recipient_id: string; message_id?: string }>(`/${igUserId}/messages`, token, {
    method: "POST",
    body: JSON.stringify({ recipient: { comment_id: commentId }, message: { text } }),
  });
}

export function replyToComment(token: string, commentId: string, text: string) {
  return call<{ id: string }>(`/${commentId}/replies`, token, {
    method: "POST",
    body: JSON.stringify({ message: text }),
  });
}

export async function refreshToken(token: string): Promise<GraphResult<{ access_token: string; expires_in: number }>> {
  try {
    const res = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.access_token) return { ok: false, status: res.status, error: body.error?.message ?? "refresh failed" };
    return { ok: true, data: body };
  } catch (err) {
    return { ok: false, status: 0, error: `network: ${(err as Error).message}` };
  }
}

export function explainError(error: string | null): string | null {
  if (!error) return null;
  if (/^200:/.test(error)) {
    return "Turn on 'Allow access to messages' for connected tools: Instagram app > Settings > Messages and story replies > Message controls > Connected tools, or Meta Business Suite > Inbox > Settings.";
  }
  if (/^190:/.test(error)) return "Instagram token expired or revoked. Generate a new token in the Meta app and paste it in Setup.";
  if (/^(3|10|230):/.test(error)) return "Missing permission. The Meta app needs instagram_business_manage_messages and instagram_business_manage_comments.";
  return null;
}
