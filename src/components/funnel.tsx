import type { Funnel } from "@/lib/stats";
import type { UiText } from "@/lib/ui-text";

export function FunnelRow({ f, tx }: { f: Funnel; tx: UiText }) {
  const items: [string, number][] = [
    [tx.f_commented, f.commented],
    [tx.f_delivered, f.delivered],
    [tx.f_opened, f.opened],
    [tx.f_captured, f.captured],
    [tx.f_emailed, f.emailed],
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {items.map(([label, n]) => (
        <div key={label} className="rounded-lg bg-zinc-50 px-3 py-2">
          <dt className="text-xs text-zinc-500">{label}</dt>
          <dd className="text-xl font-semibold tabular-nums">{n}</dd>
        </div>
      ))}
    </dl>
  );
}
