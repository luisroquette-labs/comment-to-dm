import "server-only";
import { db } from "./db";
import { randomToken } from "./crypto";

export type SettingKey =
  | "meta_app_secret"
  | "ig_access_token"
  | "ig_token_refreshed_at"
  | "ig_user_id"
  | "ig_username"
  | "ig_subscribed_at"
  | "webhook_verify_token"
  | "webhook_verified_at"
  | "webhook_last_received_at"
  | "webhook_signing_secret"
  | "resend_api_key"
  | "email_from"
  | "owned_handles"
  | "locale";

export async function getSettings(): Promise<Partial<Record<SettingKey, string>>> {
  const { data, error } = await db().from("settings").select("key,value");
  if (error) throw new Error(`settings: ${error.message}`);
  return Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
}

export async function setSettings(values: Partial<Record<SettingKey, string>>): Promise<void> {
  const rows = Object.entries(values)
    .filter(([, v]) => v !== undefined)
    .map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }));
  if (!rows.length) return;
  const { error } = await db().from("settings").upsert(rows);
  if (error) throw new Error(`settings: ${error.message}`);
}

export async function ensureGeneratedSecrets(): Promise<Partial<Record<SettingKey, string>>> {
  const s = await getSettings();
  const missing: Partial<Record<SettingKey, string>> = {};
  if (!s.webhook_verify_token) missing.webhook_verify_token = randomToken(16);
  if (!s.webhook_signing_secret) missing.webhook_signing_secret = randomToken(24);
  if (Object.keys(missing).length) await setSettings(missing);
  return { ...s, ...missing };
}

export function ownedHandles(s: Partial<Record<SettingKey, string>>): string[] {
  return [s.ig_username ?? "", ...(s.owned_handles ?? "").split(",")]
    .map((h) => h.trim().replace(/^@/, "").toLowerCase())
    .filter(Boolean);
}
