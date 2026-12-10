import Link from "next/link";
import { requireLogin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { ui } from "@/lib/ui-text";
import { logoutAction } from "@/app/actions";

export default async function DashLayout({ children }: LayoutProps<"/">) {
  await requireLogin();
  const s = await getSettings();
  const tx = ui(s.locale);
  return (
    <div className="mx-auto max-w-5xl p-6">
      <header className="mb-8 flex items-center justify-between">
        <Link href="/" className="font-semibold">{tx.app}</Link>
        <nav className="flex items-center gap-4 text-sm">
          {s.ig_username && <span className="text-zinc-500">@{s.ig_username}</span>}
          <Link href="/" className="hover:underline">{tx.nav_campaigns}</Link>
          <Link href="/setup" className="hover:underline">{tx.nav_setup}</Link>
          <form action={logoutAction}><button className="text-zinc-500 hover:underline">{tx.logout}</button></form>
        </nav>
      </header>
      {children}
    </div>
  );
}
