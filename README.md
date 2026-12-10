# comment-to-dm

Someone comments a keyword (like **"EU QUERO"**) on your Instagram post. They automatically get a DM with a link to your **vault** page. They leave name, email (and WhatsApp, if you want it), and the gift is **emailed** to them. You see everything in a small dashboard and can send every lead to your CRM.

- Uses Instagram's official **private reply** API: 1 DM per comment, no cold messages, no rate-limit tricks.
- Only replies to the keyword. It never chats with your followers.
- The gift link is never shown on the page. It only goes to the email the person typed.
- Free to run for a single creator: Vercel (Hobby) + Supabase (Free) + Resend (Free).

> Status: v1, Instagram only. X (Twitter) is planned. · Website: https://luisroquette-labs.github.io/comment-to-dm/

---

> **Prefer to let an AI do it?** Paste the prompt in [SETUP_WITH_AI.md](SETUP_WITH_AI.md) into Claude Code, Codex or Cursor. It runs the technical steps and only asks you to log in.

## What you need (about 45 minutes, once)

| Account | Why | Cost |
|---|---|---|
| Instagram **Professional** account (Business or Creator), **public** | The account that posts the giveaway | Free |
| [Meta for Developers](https://developers.facebook.com) | Lets the app read comments and send DMs | Free |
| [Supabase](https://supabase.com) | Database | Free plan |
| [Vercel](https://vercel.com) | Hosts the dashboard and the vault page | Free (Hobby) |
| [Resend](https://resend.com) + a domain you own | Sends the gift email | Free plan |

---

## Step 1 — Database (Supabase, ~5 min)

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard). Pick the region closest to your audience (for Brazil: **South America (São Paulo)**). Save the database password somewhere; you won't need it here.
   > Free plan projects pause after a week without activity, and a paused database means no DMs. Open the dashboard at least weekly, or use a paid plan for always-on campaigns.
2. Open **SQL Editor** → **New query**. Paste the full contents of [`supabase/schema.sql`](supabase/schema.sql) → **Run**. You should see "Success. No rows returned". Running it again is safe.
3. Open **Project Settings** → **Data API** and copy the **Project URL**.
4. Open **Project Settings** → **API Keys** and copy the **secret** key (starts with `sb_secret_`). On older projects use the **service_role** key from the **Legacy API keys** tab. Either works. Keep it private: it has full access to your data.

## Step 2 — Put it online (Vercel, ~5 min)

**Option A — button** (easiest):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fluisroquette-labs%2Fcomment-to-dm&env=SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY,ADMIN_PASSWORD,CRON_SECRET&envDescription=See%20README%20step%202&envLink=https%3A%2F%2Fgithub.com%2Fluisroquette-labs%2Fcomment-to-dm%23step-2--put-it-online-vercel-5-min)

1. Click the button above and sign in to Vercel with GitHub.
2. Fill the 4 fields:
   - `SUPABASE_URL`: the Project URL from step 1.
   - `SUPABASE_SERVICE_ROLE_KEY`: the key from step 1.
   - `ADMIN_PASSWORD`: a password you choose for the dashboard (12+ characters).
   - `CRON_SECRET`: any long random text (for example, mash the keyboard for 30 characters).
3. Click **Deploy** and wait ~2 minutes. Open the site address Vercel gives you (like `https://comment-to-dm-xyz.vercel.app`).
4. Sign in with your `ADMIN_PASSWORD`. You land on **Setup**. Keep this tab open.

**Option B — without the button** (for AI agents, forks or private copies): fork or copy the repo to your GitHub → in Vercel **Add New… → Project** → import it → open **Environment Variables** and add the same 4 variables → **Deploy**.

## Step 3 — Meta app (~20 min)

Meta now sets up new apps with **Unified login** (Instagram or Facebook login, no Facebook Page needed). These steps follow it.

1. Go to [developers.facebook.com/apps](https://developers.facebook.com/apps) → **Create app**.
   - Use case: **Manage messaging & content on Instagram**.
   - When asked for a **business portfolio**, pick yours (every Instagram Professional account already has one). The Unified login tab only appears for apps owned by a business portfolio.
2. In the app: **Use cases** → **Manage messaging & content on Instagram** → **Customize** → **API setup with Unified login**.
3. **Configure your app** → **Create new configuration** → **Use this configuration**. In **Redirect URL** paste your site address from step 2 (like `https://comment-to-dm-xyz.vercel.app`) → **Save**.
4. **Generate access tokens** → **Add account** → invite your Instagram account as **Instagram Tester**.
   - Accept it on [instagram.com](https://www.instagram.com) (web): **Settings** → **Website permissions** → **Apps and websites** → **Tester invites**.
   - Back in Meta, click **Generate token**, log in and copy the token. It is shown only once.
5. **App settings** → **Basic** → **App secret** → **Show** → copy it.
6. In your dashboard **Setup** page, paste the token and the app secret → **Save**. "Instagram token valid" and "Account subscribed to comments" turn green.
7. Webhooks: in the left menu open **Webhooks** → choose the **Instagram** object.
   - **Callback URL** and **Verify token**: copy both from your Setup page.
   - Click **Verify and save**. "Webhook verified by Meta" turns green after you refresh Setup.
   - Subscribe to the **comments** field.
8. Allow DMs from connected tools (if this is off, every DM fails with error 200):
   - Instagram app → **Settings** → **Messages and story replies** → **Message controls** → **Connected tools** → **Allow access to messages** ON.
   - If you can't find it: [Meta Business Suite](https://business.facebook.com) → **Inbox** → ⚙️ → **Allow access to Instagram messages**.
9. Go **Live**: **App settings** → **Basic** → add a **Privacy policy URL** (any page you control) → save → switch the app from **Development** to **Live** at the top.

> **App created before Meta's change?** If your app still shows **API setup with Instagram login**, it keeps working: generate the token there (it starts with `IGAA`), paste it with the **Instagram app secret** from that tab, and set the webhook in **2. Configure webhooks** of the same tab. The dashboard detects which kind of token you pasted.

## Step 4 — Gift email (Resend, ~10 min)

1. Create an account at [resend.com](https://resend.com) → **Domains** → add your domain → add the DNS records it shows → wait for **Verified**.
2. **API Keys** → **Create API key** (Sending access) → copy it.
3. In **Setup**, paste the key and a sender like `Your Name <gift@yourdomain.com>` → **Save**. "Email configured" turns green.

> Without a verified domain, Resend only delivers to your own email. Your leads won't get the gift.

## Step 5 — First campaign (~5 min)

1. **Campaigns** → **New campaign**.
2. Fill the keyword, the gift link (it is only sent by email) and the vault title. The default texts are ready to use; `{link}` is replaced by the vault link.
3. **Create campaign** → in **Posts in this campaign**, tick the post(s) → **Save posts**.
4. Ask a friend to comment the keyword on that post. In a few seconds they get a DM, the comment gets a public reply, and the dashboard shows the lead. When they fill the vault form, the gift arrives in their email.

---

## Send leads to your CRM

In the campaign, set **Your CRM webhook** to any `https` URL (Zapier, Make, n8n, HubSpot, RD Station…). For every captured lead we send:

```json
{
  "event": "lead.captured",
  "campaign": { "id": "…", "slug": "my-gift", "name": "My gift" },
  "lead": {
    "name": "Ana Souza",
    "email": "ana@example.com",
    "whatsapp": "+5511988887777",
    "instagram_username": "ana",
    "consent_text": "…",
    "consent_at": "2026-12-10T12:00:00Z",
    "utm": { "utm_source": "instagram", "utm_medium": "dm", "utm_campaign": "my-gift" }
  },
  "captured_at": "2026-12-10T12:00:00Z"
}
```

Header `X-Comment-To-DM-Signature: sha256=<HMAC-SHA256 of the raw body>` uses the secret shown in **Setup**. Failed deliveries are retried. You can also **Export CSV** from each campaign.

## How it behaves

- **Keyword matching** (per campaign): *Exact* (default): "eu quero!!" counts, "eu quero o link" doesn't. *Contains*: the keyword anywhere. *Contains or short request*: also "quero", "manda", "link".
- **One DM per person per campaign.** Repeated comments are ignored.
- **Never DMs you**: your own account and any handles listed in Setup are skipped.
- **Retries**: a failed DM is retried for up to 7 days (Instagram's limit for private replies). Errors that can never succeed (the person can't receive DMs, or the window closed) fail at once and get the public failure reply. Retries run when new comments arrive, once a day, and when you click **Process queue now**.
- **Abuse limits**: the vault form accepts 5 submissions per IP every 10 minutes and 300 per campaign per hour. The IP comes from `x-forwarded-for`, which is trustworthy on Vercel; behind another host, make sure your proxy sets it.
- **WhatsApp field**: on by default; untick *Ask for WhatsApp* in a campaign to ask only name and email.
- **Alert**: if 3+ people commented in 48h and nobody got the DM, the dashboard shows a red alert.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Lead shows error `200: …` | Turn on **Allow access to messages** (step 3.8). Then click **Process queue now**. |
| Lead shows error `190: …` | Token expired or revoked. Generate a new one (step 3.4) and paste it in Setup. Older `IGAA` tokens are refreshed weekly by the daily job. |
| "this token shares N Instagram accounts" in Setup | During **Generate token**, share only the account that runs the giveaway, then paste the new token. |
| Lead `failed` with `551` or `10` | Instagram won't let that person get a DM (privacy settings, or the 7-day window closed). The failure reply is posted on their comment asking them to message you. |
| Red banner "invalid signature" in Setup | The app secret in Setup doesn't match the one Meta signs with. Paste the **App secret** from **App settings → Basic** (older Instagram-login apps: the Instagram app secret). |
| Daily job | Runs at 09:00 UTC. On the Vercel Hobby plan it runs once a day with loose timing; retries also run on every new comment and when you click **Process queue now**. |
| Nothing appears when someone comments | Check Setup: all items green? Is the account **public**? App **Live** (step 3.9)? `comments` subscribed? Is the post ticked in the campaign? Still nothing from other people: request **Advanced Access** for `instagram_manage_comments` and `instagram_manage_messages` in **App Review** (Meta may ask for business verification). |
| Email status `pending` with an error | Check the Resend key and that the sender domain is verified. |
| "Missing SUPABASE_URL…" on the site | Env vars not set in Vercel → Project → Settings → Environment Variables, then redeploy. |

## Updating

1. Run the latest [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor **first**. It is safe to rerun and adds any new columns.
2. Then sync your fork on GitHub (**Sync fork**) or redeploy in Vercel.

Doing it in the other order can make vault pages return 404 until the SQL runs.

## Local development

```bash
cp .env.example .env.local   # the file starts with a dot; fill the 4 values
npm install
npm run dev                   # http://localhost:3000
npm run preflight:ci          # typecheck + lint + tests
```

## License

MIT
