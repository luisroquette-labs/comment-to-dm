import "server-only";
import { db } from "./db";

export type Funnel = { commented: number; delivered: number; opened: number; captured: number; emailed: number };

async function count(table: "leads" | "captures", campaignId: string, filter?: (q: any) => any): Promise<number> { // eslint-disable-line @typescript-eslint/no-explicit-any
  let q = db().from(table).select("id", { count: "exact", head: true }).eq("campaign_id", campaignId);
  if (filter) q = filter(q);
  const { count: c } = await q;
  return c ?? 0;
}

export async function funnel(campaignId: string): Promise<Funnel> {
  const [commented, delivered, opened, captured, emailed] = await Promise.all([
    count("leads", campaignId),
    count("leads", campaignId, (q) => q.eq("status", "delivered")),
    count("leads", campaignId, (q) => q.not("opened_at", "is", null)),
    count("captures", campaignId),
    count("captures", campaignId, (q) => q.eq("email_status", "sent")),
  ]);
  return { commented, delivered, opened, captured, emailed };
}

export async function undeliveredAlert(): Promise<number> {
  const since = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  const [{ count: total }, { count: delivered }] = await Promise.all([
    db().from("leads").select("id", { count: "exact", head: true }).gte("created_at", since),
    db().from("leads").select("id", { count: "exact", head: true }).gte("created_at", since).eq("status", "delivered"),
  ]);
  return (total ?? 0) >= 3 && (delivered ?? 0) === 0 ? (total ?? 0) : 0;
}
