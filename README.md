# comment-to-dm

Someone comments a keyword (like **"EU QUERO"**) on your Instagram post. They automatically get a DM with a link to your **vault** page. They leave name, email and WhatsApp, and the gift is **emailed** to them. You see everything in a small dashboard and can send every lead to your CRM.

- Uses Instagram's official **private reply** API: 1 DM per comment, no cold messages, no rate-limit tricks.
- Only replies to the keyword. It never chats with your followers.
- The gift link is never shown on the page. It only goes to the email the person typed.
- Free to run for a single creator: Vercel (Hobby) + Supabase (Free) + Resend (Free).

> Status: v1, Instagram only. X (Twitter) is planned.

---

> **Prefer to let an AI do it?** Paste the prompt in [SETUP_WITH_AI.md](SETUP_WITH_AI.md) into Claude Code, Codex or Cursor. It runs the technical steps and only asks you to log in.

## What you need (about 45 minutes, once)

| Account | Why | Cost |
|---|---|---|
| Instagram **Professional** account (Business or Creator) | The account that posts the giveaway | Free |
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

1. Go to [developers.facebook.com/apps](https://developers.facebook.com/apps) → **Create app**.
   - Use case: **Manage messaging & content on Instagram**.
   - Finish the wizard (app name can be anything).
2. In the app, open **Instagram** → **API setup with Instagram login**.
3. **1. Generate access tokens** → **Add account** → log in with your Instagram Professional account → **Generate token**. Copy the token.
4. **3. Set up Instagram business login** → copy the **Instagram app secret**.
5. In your dashboard **Setup** page, paste the token and the Instagram app secret → **Save**. "Instagram token valid" and "Account subscribed to comments" turn green.
6. Back in Meta, **2. Configure webhooks**:
   - **Callback URL** and **Verify token**: copy both from your Setup page.
   - Click **Verify and save**. "Webhook verified by Meta" turns green after you refresh Setup.
   - In the field list, turn on **comments** (Subscribe).
7. Allow DMs from connected tools (if this is off, every DM fails with error 200):
   - Instagram app → **Settings** → **Messages and story replies** → **Message controls** → **Connected tools** → **Allow access to messages** ON.
   - If you can't find it: [Meta Business Suite](https://business.facebook.com) → **Inbox** → ⚙️ → **Allow access to Instagram messages**.
8. Go **Live**: **App settings** → **Basic** → add a **Privacy policy URL** (any page you control) → save → switch the app from **Development** to **Live** at the top. In Development mode Meta only sends comments from people who have a role in the app.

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
- **Retries**: a failed DM is retried for up to 7 days (Instagram's limit for private replies). Retries run when new comments arrive, once a day, and when you click **Process queue now**.
- **Abuse limits**: the vault form accepts 5 submissions per IP every 10 minutes and 300 per campaign per hour. The IP comes from `x-forwarded-for`, which is trustworthy on Vercel; behind another host, make sure your proxy sets it.
- **Alert**: if 3+ people commented in 48h and nobody got the DM, the dashboard shows a red alert.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Lead shows error `200: …` | Turn on **Allow access to messages** (step 3.7). Then click **Process queue now**. |
| Lead shows error `190: …` | Token expired. Generate a new one (step 3.3) and paste it in Setup. Tokens are refreshed weekly by the daily job. |
| Daily job | Runs at 09:00 UTC. On the Vercel Hobby plan it runs once a day with loose timing; retries also run on every new comment and when you click **Process queue now**. |
| Nothing appears when someone comments | Check Setup: all items green? App **Live** (step 3.8)? `comments` subscribed? Is the post ticked in the campaign? |
| Email status `pending` with an error | Check the Resend key and that the sender domain is verified. |
| "Missing SUPABASE_URL…" on the site | Env vars not set in Vercel → Project → Settings → Environment Variables, then redeploy. |

## Local development

```bash
cp .env.example .env.local   # the file starts with a dot; fill the 4 values
npm install
npm run dev                   # http://localhost:3000
npm run preflight:ci          # typecheck + lint + tests
```

## License

MIT
