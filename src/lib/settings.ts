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
  | "webhook_last_rejected_at"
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
  if (s.webhook_verify_token && s.webhook_signing_secret) return s;
  const now = new Date().toISOString();
  const { error } = await db()
    .from("settings")
    .upsert(
      [
        { key: "webhook_verify_token", value: randomToken(16), updated_at: now },
        { key: "webhook_signing_secret", value: randomToken(24), updated_at: now },
      ],
      { onConflict: "key", ignoreDuplicates: true },
    );
  if (error) throw new Error(`settings: ${error.message}`);
  const stored = await getSettings();
  if (!stored.webhook_verify_token || !stored.webhook_signing_secret) {
    throw new Error("settings: webhook secrets missing after generation");
  }
  return stored;
}

export function ownedHandles(s: Partial<Record<SettingKey, string>>): string[] {
  return [s.ig_username ?? "", ...(s.owned_handles ?? "").split(",")]
    .map((h) => h.trim().replace(/^@/, "").toLowerCase())
    .filter(Boolean);
}
