import { loginAction } from "@/app/actions";
import { ui } from "@/lib/ui-text";
import { getSettings } from "@/lib/settings";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const tx = ui((await getSettings().catch(() => ({}) as { locale?: string })).locale);
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form action={loginAction} className="card w-full max-w-sm space-y-4">
        <h1 className="text-lg font-semibold">{tx.login_title}</h1>
        <div>
          <label className="label" htmlFor="password">{tx.password}</label>
          <input className="input" id="password" name="password" type="password" required autoFocus />
        </div>
        {sp.error && <p className="text-sm text-red-600">{tx.wrong_password}</p>}
        <button className="btn w-full">{tx.login}</button>
      </form>
    </main>
  );
}
