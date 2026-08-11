# Task 8 — App Frontend: Dashboard, Coverage, Alerts

**Est:** 1.5h · **Depends on:** Task 7

## Objective

The merchant's "is my quiz actually working?" screen: six persona coverage cards, an alerts strip, and a recent-activity feed — all Polaris, looking native to Shopify admin.

## Steps

### 8.1 Frontend plumbing — `app/web/frontend/`

The template already provides Vite + React + Polaris `AppProvider` + App Bridge + `useAuthenticatedFetch` + React Router. Set up:

- Routes: `/` Dashboard · `/personas/:id` Persona editor (Task 9) · `/translations` Spec translator (Task 9) · `/activity` Activity log (Task 9)
- Navigation via App Bridge `NavMenu` so links appear in the Shopify admin sidebar under the app
- A thin `api.js` wrapper over `useAuthenticatedFetch` with JSON + error normalization (surfaces the backend's friendly 502 messages as Polaris `Toast`/`Banner`)

### 8.2 Dashboard page — `pages/Dashboard.jsx`

Data: single `GET /api/dashboard`.

- **Alerts strip** (top): one Polaris `Banner` per gap alert, warning tone, plain-English copy straight from the API ("Video Editor has no products under $1,200 — shoppers on a budget see empty results."), each with a "Fix →" action deep-linking to that persona's editor.
- **Coverage grid**: 6 cards (Polaris `Card` in a responsive grid). Each: persona icon + name, Coverage Score as large number + tone-colored `Badge` (0–49 critical / 50–79 warning / 80+ success), `ProgressBar` for the score, "X products assigned", budget-fit line ("Covers $800–$2,400 of a $600–$1,500 target"), footer link "Edit persona".
- **Recent activity** (bottom): last 10 log rows as a simple list (icon per action type, relative time), "View all →" to `/activity`.

### 8.3 Empty & loading states (design §4 — guide, don't dead-end)

- No personas yet: Polaris `EmptyState` — "No personas yet. Create your first one, or load the 6 Clearspec starter personas." Primary action hits `POST /api/personas/seed`, then refetches. This is also our demo-reset button.
- Loading: `SkeletonPage` + skeleton cards. Errors: `Banner` with retry button.

### 8.4 Visual QA inside the admin iframe

Run through at common admin widths (Polaris grid should handle it) and confirm the app title bar, nav menu, and toasts behave embedded — not in a bare browser tab.

## Acceptance criteria

- [ ] Dashboard renders live data from MySQL through the authenticated API, embedded in the dev store admin
- [ ] Seed button on the empty state populates 6 personas and the grid appears without a manual refresh
- [ ] Alert banners show for at least one deliberately-broken persona (e.g. gamer with zero products) and deep-link to the editor
- [ ] Score badge tones match thresholds; skeleton loading shown on first paint
- [ ] Commit: `feat(app): dashboard with coverage cards, gap alerts, activity feed`
