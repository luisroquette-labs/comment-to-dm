import "server-only";

// Tokens from "API setup with Instagram login" start with IG and use graph.instagram.com.
// Tokens from "API setup with Unified login" (all new Meta apps) use graph.facebook.com.
export function isInstagramLoginToken(token: string): boolean {
  return token.startsWith("IG");
}

// INSTAGRAM_GRAPH_URL exists only to point end-to-end tests at a local mock Graph API.
export function graphBase(token = "", override = process.env.INSTAGRAM_GRAPH_URL): string {
  if (!override) return isInstagramLoginToken(token) ? "https://graph.instagram.com/v24.0" : "https://graph.facebook.com/v24.0";
  if (!/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(override)) {
    throw new Error("INSTAGRAM_GRAPH_URL may only point at localhost");
  }
  return override.replace(/\/$/, "");
}

export type GraphResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string; code?: number; subcode?: number };

async function call<T>(path: string, token: string, init?: RequestInit): Promise<GraphResult<T>> {
  try {
    const res = await fetch(`${graphBase(token)}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.error) {
      const e = body.error ?? {};
      return { ok: false, status: res.status, code: e.code, subcode: e.error_subcode, error: `${e.code ?? res.status}: ${e.message ?? "unknown error"}` };
    }
    return { ok: true, data: body as T };
  } catch (err) {
    return { ok: false, status: 0, error: `network: ${(err as Error).message}` };
  }
}

export async function getMe(token: string): Promise<GraphResult<{ user_id: string; username: string }>> {
  if (isInstagramLoginToken(token)) return call<{ user_id: string; username: string }>("/me?fields=user_id,username", token);
  const res = await call<{ data: { id: string; username: string }[] }>("/me/assigned_instagram_accounts?fields=id,username", token);
  if (!res.ok) return res;
  const accounts = res.data.data ?? [];
  if (accounts.length === 0) return { ok: false, status: 0, error: "no Instagram account was shared with this token" };
  if (accounts.length > 1) {
    return {
      ok: false,
      status: 0,
      error: `this token shares ${accounts.length} Instagram accounts (${accounts.map((a) => "@" + a.username).join(", ")}). Generate a token that shares only the giveaway account.`,
    };
  }
  const account = accounts[0];
  return { ok: true, data: { user_id: account.id, username: account.username } };
}

const IG_ID = /^\d+$/;

export function subscribeApp(token: string, igUserId: string): Promise<GraphResult<{ success: boolean }>> {
  if (!isInstagramLoginToken(token) && !IG_ID.test(igUserId)) return Promise.resolve({ ok: false, status: 0, error: "missing Instagram account id" });
  const owner = isInstagramLoginToken(token) ? "me" : igUserId;
  return call<{ success: boolean }>(`/${owner}/subscribed_apps?subscribed_fields=comments`, token, { method: "POST" });
}

export type Media = { id: string; caption?: string; permalink: string; thumbnail_url?: string; media_url?: string; media_type: string; timestamp: string };

export function listMedia(token: string, igUserId: string): Promise<GraphResult<{ data: Media[] }>> {
  if (!isInstagramLoginToken(token) && !IG_ID.test(igUserId)) return Promise.resolve({ ok: false, status: 0, error: "missing Instagram account id" });
  const owner = isInstagramLoginToken(token) ? "me" : igUserId;
  return call<{ data: Media[] }>(`/${owner}/media?fields=id,caption,permalink,thumbnail_url,media_url,media_type,timestamp&limit=24`, token);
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
    const res = await fetch(`${new URL(graphBase(token)).origin}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(token)}`, {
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
  if (/^(3|10|230):/.test(error)) return "Missing permission. The Meta app needs the messages and comments permissions (instagram_manage_messages and instagram_manage_comments, or the instagram_business_* ones on older apps).";
  return null;
}
