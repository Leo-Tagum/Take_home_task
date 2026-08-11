# Task 9 — App Workflows: Persona Editor, Spec Translator, Activity Log

**Est:** 1.5h · **Depends on:** Task 8

## Objective

The create/update workflows (requirement) and the full activity page. The spec translator is the bridge that makes theme + app one product — merchant writes plain English here, shopper reads it on the product page.

## Steps

### 9.1 Persona editor — `pages/PersonaEditor.jsx` (`/personas/new`, `/personas/:id`)

- Polaris form: name, icon (emoji text field), description, budget min/max (`TextField type="number"` pair with validation min < max), active `Checkbox`
- **Product assignment**: "Add products" button → App Bridge **ResourcePicker** (products, multiple). Selected products render as a `ResourceList`: thumbnail, title, price, and a per-product **fit note** `TextField` ("Why this fits: e.g. Runs Revit and SketchUp smoothly") + remove
- Save → `POST/PATCH /api/personas/:id` then `PUT /api/personas/:id/products`; `ContextualSaveBar` for dirty state; success `Toast`; deep-linkable from dashboard alerts ("Fix →")
- Delete with confirmation modal (cascade removes assignments — warn about it in the modal copy)

### 9.2 Spec translator — `pages/Translations.jsx` (`/translations`)

- Product select via ResourcePicker → loads `GET /api/products/:gid/translations`
- Editable table, one row per spec field: **Spec** (select from common fields: RAM, Processor, Graphics, Storage, Display, Battery, Weight — plus free text), **Technical value** ("16GB DDR5"), **Plain English** ("Keeps 30+ tabs and big design files open without slowing down"). Add row / remove row.
- Ghost-text examples in empty fields teach the merchant the voice (same plain-English tone as the storefront — design §4)
- Save → `PUT` (backend upserts + syncs metafield). Show sync state: "Synced to storefront ✓ 2:41 PM" from `synced_at`, or warning `Banner` with retry if the metafield sync failed.
- **Verify the loop end-to-end**: edit a translation → refresh the storefront product page → "What this means for you" updates. Screenshot this for the README (it's the money shot).

### 9.3 Activity log — `pages/Activity.jsx` (`/activity`)

- `GET /api/activity` rendered as Polaris `IndexTable`: time (relative + absolute tooltip), actor, action `Badge` (created/updated/deleted/synced/seeded with tones), entity, human-readable summary built from `details` JSON ("Assigned 3 products to *Video Editor*")
- `Filters` bar: by action type + entity type; pagination (50/page)
- Row click → details modal showing the before/after JSON (formatted) — cheap but impressive auditability

## Acceptance criteria

- [ ] Create → edit → delete persona full cycle works with validation and toasts; assignments persist with fit notes
- [ ] Translator round-trip: save in app → metafield updated → storefront section shows new copy
- [ ] Every action above appears in the activity page with correct filters and details modal
- [ ] Dashboard coverage scores/alerts change when a persona gains products or budget-fitting items (logic loop closed)
- [ ] Commit: `feat(app): persona editor, spec translator with metafield sync, activity page`
