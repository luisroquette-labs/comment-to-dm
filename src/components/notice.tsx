export function Notice({ kind, children }: { kind: "ok" | "error" | "warn"; children: React.ReactNode }) {
  const cls = { ok: "border-green-200 bg-green-50 text-green-800", error: "border-red-200 bg-red-50 text-red-800", warn: "border-amber-200 bg-amber-50 text-amber-900" }[kind];
  return <div role={kind === "error" ? "alert" : "status"} className={`mb-4 rounded-lg border px-4 py-3 text-sm ${cls}`}>{children}</div>;
}
