export type MatchMode = "exact" | "contains" | "contains_or_short_request";

export function normalize(text: string): string {
  return text
    .replace(/^\s*@\S+\s+/, "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toUpperCase();
}

const SHORT_REQUEST = /\b(QUERO|MANDA|LINK|ACESSO|WANT|SEND)\b/;

export function matchesTrigger(text: string, keyword: string, mode: MatchMode): boolean {
  const t = normalize(text ?? "");
  const k = normalize(keyword);
  if (!t || !k) return false;
  if (mode === "exact") return t === k;
  if (` ${t} `.includes(` ${k} `)) return true;
  if (mode === "contains_or_short_request") {
    return t.split(" ").length <= 2 && SHORT_REQUEST.test(t);
  }
  return false;
}
