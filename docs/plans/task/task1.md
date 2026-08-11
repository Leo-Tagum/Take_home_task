# Task 1 — Environment & Project Scaffolding

**Est:** 1h · **Depends on:** nothing · **Blocks:** everything else

## Objective

A working dev loop for both deliverables: theme hot-reloading against the dev store, app scaffold running embedded in the dev store's admin, MySQL up in Docker.

## Prerequisites already in place

- Shopify Partner account + development store
- Node.js, npm, git installed

## Steps

### 1.1 Install tooling

```powershell
npm install -g @shopify/cli@latest
shopify version          # verify
docker --version         # verify Docker Desktop is installed AND running
```

If Docker Desktop is not installed: install it now (winget: `winget install Docker.DockerDesktop`), or fall back to a local MySQL install — but Docker is preferred (clean teardown, no config drift).

### 1.2 MySQL via Docker

```powershell
docker run --name clearspec-mysql `
  -e MYSQL_ROOT_PASSWORD=clearspec `
  -e MYSQL_DATABASE=persona_manager `
  -p 3307:3306 -d mysql:8
docker ps                # confirm container is Up
```

Host port is **3307** (3306 is occupied by `pc-advisor-mysql` from another project).

Connection string for later: `mysql://root:clearspec@localhost:3307/persona_manager`

### 1.3 Scaffold the theme (Skeleton)

From the project root:

```powershell
shopify theme init theme --clone-url https://github.com/Shopify/skeleton-theme
cd theme
shopify theme dev --store <your-dev-store>.myshopify.com
```

Confirm the bare theme renders at the localhost preview URL. Leave this dev server as our theme loop.

### 1.4 Scaffold the app

Use Shopify's official **Node template** — it is exactly our required stack (Express backend + Vite/React frontend + `@shopify/shopify-app-express`), with SQLite session storage we will replace with Drizzle/MySQL in Task 7:

```powershell
shopify app init --template https://github.com/Shopify/shopify-app-template-node --name app
cd app
shopify app dev          # first run: log in, select Partner org, create app, pick dev store
```

`shopify app dev` opens a tunnel, updates the app URLs, and prompts to install on the dev store. Confirm the template app loads **embedded inside the dev store admin**.

### 1.5 Repo hygiene

- Ensure `.gitignore` covers `node_modules/`, `.env`, `*.sqlite`.
- Create `app/web/.env` (or confirm CLI-managed env) — add `DATABASE_URL=mysql://root:clearspec@localhost:3306/persona_manager` for Task 7.
- Commit: `chore: scaffold skeleton theme and node app template`

## Acceptance criteria

- [ ] `shopify theme dev` serves the Skeleton theme against the dev store
- [ ] Template app opens embedded in the dev store admin (OAuth install completed once)
- [ ] `docker ps` shows MySQL healthy; can connect with a client (`docker exec -it clearspec-mysql mysql -uroot -pclearspec persona_manager`)
- [ ] Initial scaffold committed

## Risks / notes

- If `shopify app init --template` flag is rejected by a newer CLI version, clone the template repo manually into `app/` and run `shopify app dev` inside it — the CLI links any folder with a `shopify.app.toml`.
- OAuth/tunnel issues are the #1 schedule risk of the day. If `shopify app dev` misbehaves for >30 min, switch to theme tasks (2–6) and return.
