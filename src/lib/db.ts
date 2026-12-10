import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    client = createClient(url, key, {
      auth: { persistSession: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    });
  }
  return client;
}

export type Campaign = {
  id: string;
  slug: string;
  name: string;
  keyword: string;
  match_mode: "exact" | "contains" | "contains_or_short_request";
  dm_text: string;
  reply_ok: string;
  reply_fail: string;
  prize_url: string;
  email_subject: string;
  email_body: string;
  vault_title: string;
  vault_description: string;
  brand_color: string;
  webhook_url: string | null;
  ask_whatsapp: boolean;
  status: "active" | "paused";
  created_at: string;
};

export type Lead = {
  id: string;
  campaign_id: string;
  commenter_id: string;
  commenter_username: string | null;
  comment_id: string;
  comment_text: string | null;
  media_id: string | null;
  status: "commented" | "delivered" | "failed";
  reserved_at: string | null;
  delivered_message_id: string | null;
  delivered_at: string | null;
  opened_at: string | null;
  public_reply_done: boolean;
  attempts: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
};

export type Capture = {
  id: string;
  campaign_id: string;
  lead_id: string | null;
  name: string;
  email: string;
  whatsapp: string;
  consent_text: string;
  consent_at: string;
  utm: Record<string, string>;
  email_status: "pending" | "sent" | "failed";
  email_id: string | null;
  email_attempts: number;
  email_error: string | null;
  webhook_status: "none" | "pending" | "sent" | "failed";
  webhook_attempts: number;
  webhook_error: string | null;
  created_at: string;
};
