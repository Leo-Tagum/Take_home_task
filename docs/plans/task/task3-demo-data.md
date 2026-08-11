# Task 3.5 — Dev-store demo data

Manual admin-side step (product creation + metafield values aren't things a
theme codebase can express — they're store data). Task 10 replaces this with
a fuller ~14-product seed; this is just enough to develop and demo Task 3's
acceptance criteria against real data.

## One-time setup: metafield definitions

**Settings → Custom data → Products → Add definition**, twice:

| Name | Namespace and key | Type |
|---|---|---|
| Benefit line | `clearspec.benefit_line` | Single line text |
| Spec translations | `clearspec.spec_translations` | JSON |

(Task 9's Persona Manager app writes these two going forward — this just
creates the definitions so you can set values by hand today.)

## The 8 products

Create each as a normal product (any placeholder image is fine). Tags are
comma-separated in the product's Tags field.

| # | Title | Vendor | Price | Tags |
|---|---|---|---|---|
| 1 | Voyager 14 | Clearspec | $799 | `persona:student, persona:teacher, category:computer, budget:low` |
| 2 | Atlas Pro 16 | Clearspec | $1,899 | `persona:architect, persona:video-editor, category:computer, budget:high` |
| 3 | Nomad Air 13 | Clearspec | $649 | `persona:beginner, persona:student, category:computer, budget:low` |
| 4 | Forge Tower | Clearspec | $2,400 | `persona:gamer, persona:video-editor, category:computer, budget:high` |
| 5 | ClearView 27" | Clearspec | $329 | `persona:architect, persona:video-editor, persona:gamer, category:monitor, budget:mid` |
| 6 | QuietType Keyboard | Clearspec | $59 | `persona:student, persona:teacher, category:keyboard, budget:low` |
| 7 | GlidePoint Mouse | Clearspec | $39 | `persona:student, persona:beginner, category:mouse, budget:low` |
| 8 | ClearVoice Headset | Clearspec | $89 | `persona:gamer, persona:teacher, category:headset, budget:mid` |

1–8 give every persona at least one match and all 6 My Setup categories
(computer/monitor/keyboard/mouse/headset — webcam is left uncovered on
purpose until Task 10's fuller pass, so the My Setup drawer has something
real to show as incomplete).

Products 1–8 all need `category:*` and `persona:*` tags for the collection
pills and My Setup buttons to have something to filter/fill. Make sure at
least one product (e.g. #1) has **no** `budget:` variety issue — not
required for Task 3, just keep tags exactly as listed so the demo matches
what's described below.

## `clearspec.benefit_line` (set on at least 3 — do all 4 below)

| Product | Value |
|---|---|
| Voyager 14 | Handles homework, video calls, and a browser full of tabs without slowing down. |
| Atlas Pro 16 | Runs Revit and SketchUp smoothly, even on big building models. |
| Forge Tower | Built for high frame rates at 1440p, no compromises. |
| ClearView 27" | Sharp enough for detail work, big enough to see the whole floor plan. |

## `clearspec.spec_translations` (JSON — set on 2, leave the rest empty)

Set on **Atlas Pro 16** so the "What this means for you" section has
something to render:

```json
[
  { "spec": "GPU", "value": "RTX 4060 8GB", "plain": "Handles Revit, SketchUp, and Premiere renders without choking mid-project." },
  { "spec": "RAM", "value": "32GB DDR5", "plain": "Keeps 30+ browser tabs and huge CAD files open without slowing down." },
  { "spec": "Storage", "value": "1TB NVMe SSD", "plain": "Boots in seconds and has room for years of project files." }
]
```

And on **Forge Tower**:

```json
[
  { "spec": "GPU", "value": "RTX 4070 12GB", "plain": "Runs modern games at high settings and 1440p without dropping frames." },
  { "spec": "CPU", "value": "Ryzen 7 8700X", "plain": "Handles heavy multitasking — streaming, Discord, and the game itself — at once." }
]
```

Leave the other 6 products' `spec_translations` metafield unset — that's how
you verify the section disappears cleanly (acceptance criterion 3).

## Why these tags specifically

- **Persona pills** (`sections/collection-grid.liquid`) filter `/collections/all` by `persona:<slug>`. With the table above, every one of the 6 pills returns at least one product — no pill dead-ends.
- **Add to My Setup** (`snippets/product-card.liquid`, `sections/product-main.liquid`) reads the `category:` tag. Products 1–8 cover 5 of 6 categories so the drawer (Task 5) has a mix of filled and empty slots to show.
- **Add to cart → checkout** works with any of the 8 once they're published and have at least one variant with inventory (or "Continue selling when out of stock") enabled.
