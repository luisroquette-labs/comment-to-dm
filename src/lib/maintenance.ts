import "server-only";
import { retryPendingLeads } from "./leads";
import { retryPendingCaptures } from "./captures";
import { getSettings, setSettings } from "./settings";
import { isInstagramLoginToken, refreshToken } from "./instagram";

const REFRESH_EVERY_MS = 7 * 24 * 60 * 60 * 1000;

export async function runMaintenance(baseUrl: string) {
  const s = await getSettings();
  let tokenRefresh = "skipped";
  const last = s.ig_token_refreshed_at ? new Date(s.ig_token_refreshed_at).getTime() : 0;
  if (s.ig_access_token && isInstagramLoginToken(s.ig_access_token) && Date.now() - last > REFRESH_EVERY_MS) {
    const r = await refreshToken(s.ig_access_token);
    if (r.ok) {
      await setSettings({ ig_access_token: r.data.access_token, ig_token_refreshed_at: new Date().toISOString() });
      tokenRefresh = "refreshed";
    } else tokenRefresh = `failed: ${r.error}`;
  }
  const leads = await retryPendingLeads(baseUrl, 25);
  const captures = await retryPendingCaptures(50);
  return { tokenRefresh, leads, captures };
}
