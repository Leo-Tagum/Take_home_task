# Learning Log

Personal notes as I build this — what I built, why it works the way it does, and what to go study further. Not a deliverable, not polished — just for me.

Entry format:
1. **What I built**
2. **Why it works this way**
3. **To study further**

---

## Day 1 — Milestone A: app installs & embeds, default auth

1. **What I built:** Scaffolded `/app` from Shopify's official Node/Express + Vite/React template, ran `shopify app dev` against the dev store (`purposebuilt-jhshgmev.myshopify.com`), approved the install, and confirmed the app renders embedded inside Shopify admin (the default "Product Counter" demo page).

2. **Why it works this way:** The app is a completely normal external web app (Node backend + React frontend) — Shopify doesn't host it. "Embedded" just means Shopify loads the app's URL inside an iframe within the admin UI. During dev, `shopify app dev` runs the app locally *and* opens a public tunnel so Shopify's servers/browser can reach `localhost` — that tunnel is what the Preview URL pointed at. Auth uses the classic OAuth **redirect flow** (`shopify.auth.begin()` → `/api/auth/callback`), not token exchange — the officially-maintained `@shopify/shopify-app-express` package only supports the redirect pattern; token exchange would require hand-rolling against the lower-level `@shopify/shopify-api` package instead. Went with the maintained default — see `APP_DECISIONS.md` for the full reasoning. Session data (right now, which shop installed + its access token) is stored by the template's default `SQLiteSessionStorage` — that gets swapped for a custom Drizzle+MySQL version next (Milestone B), while keeping this default flow proven-working first so any bug introduced later is isolated to the storage swap, not the whole auth chain.

3. **To study further:** How the dev tunnel actually works under the hood (what `shopify app dev` is doing to expose localhost publicly); the mechanics of the classic OAuth redirect flow inside an iframe (why "exit iframe" pages are needed, what App Bridge does there); what a Shopify "session" object actually contains beyond just the access token.

---

