# Set up comment-to-dm with your AI agent

Paste this into Claude Code, Codex, Cursor or any coding agent that can run commands. The agent does the technical parts. You only log in where it asks.

```text
Set up https://github.com/luisroquette-labs/comment-to-dm for me, following its README.md step by step.

Rules:
- Do the technical steps yourself (clone, Supabase SQL, Vercel deploy, env vars).
- Stop and ask me only when I must log in, click something in a website, or choose a password.
- Never print my keys or tokens back to me in full.
- After each README step, tell me in one line what is done and what is next.
- At the end, open my dashboard Setup page and confirm every status item is green.
  Then help me create the first campaign and test it with a friend's comment.
```

## What the agent cannot do for you

These need your own login, so the agent will pause and ask:

1. Create the Supabase, Vercel, Meta for Developers and Resend accounts.
2. In the Meta app: **Add account** with your Instagram login, and switch the app to **Live**.
3. In Instagram: turn on **Allow access to messages** for connected tools.
4. Add the DNS records for your email domain in your domain provider.
