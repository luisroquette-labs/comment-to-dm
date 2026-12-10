# Set up comment-to-dm with your AI agent

Paste this into Claude Code, Codex, Cursor or any coding agent that can run commands. The agent does the technical parts. You only log in where it asks.

```text
Set up https://github.com/luisroquette-labs/comment-to-dm for me, following its README.md step by step.

Rules:
- Do the technical steps yourself (clone, Supabase SQL, Vercel deploy, env vars).
- Generate ADMIN_PASSWORD (16+ random characters) and CRON_SECRET yourself; tell me to save ADMIN_PASSWORD in my password manager.
- Stop and ask me only when I must log in or click something in a website.
- If you can't deploy with the README button, use README step 2, Option B.
- Never print my keys or tokens back to me in full.
- After each README step, tell me in one line what is done and what is next.
- After step 2, confirm the dashboard opens. The Instagram and email items in Setup turn green only after steps 3 and 4.
- At the end, confirm every Setup item is green, then help me create the first campaign and test it with a friend's comment.
```

## What the agent cannot do for you

These need your own login, so the agent will pause and ask:

1. Create the Supabase, Vercel, Meta for Developers and Resend accounts.
2. Copy the Supabase **secret** key (Project Settings → API Keys) and give it to the agent or paste it in Vercel. Most agent connectors can't read this key.
3. In the Meta app (**API setup with Unified login**): accept the Instagram Tester invite on instagram.com, click **Generate token** and log in, then switch the app to **Live**.
4. In Instagram: turn on **Allow access to messages** for connected tools.
5. Add the DNS records for your email domain in your domain provider.
