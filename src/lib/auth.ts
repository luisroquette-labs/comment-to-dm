import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hmacHex, safeEqual } from "./crypto";

const COOKIE = "ctd_session";
const MAX_AGE_S = 30 * 24 * 60 * 60;

function key(): string {
  const p = process.env.ADMIN_PASSWORD;
  if (!p || p.length < 12) throw new Error("ADMIN_PASSWORD must be set (12+ characters)");
  return `ctd-session:${p}`;
}

export function checkPassword(input: string): boolean {
  return safeEqual(hmacHex(key(), input), hmacHex(key(), process.env.ADMIN_PASSWORD ?? ""));
}

export async function startSession(): Promise<void> {
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE_S);
  (await cookies()).set(COOKIE, `${exp}.${hmacHex(key(), exp)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: MAX_AGE_S, path: "/" });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function isLoggedIn(): Promise<boolean> {
  const v = (await cookies()).get(COOKIE)?.value;
  if (!v) return false;
  const [exp, sig] = v.split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return safeEqual(sig, hmacHex(key(), exp));
}

export async function requireLogin(): Promise<void> {
  if (!(await isLoggedIn())) redirect("/login");
}

export function isCronRequest(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`);
}
