// @ts-check
/**
 * Clearspec — the ~14-product "hero" seed (task10.md 10.3). Separate from
 * `computer-parts-catalog.js` (34 real, budget-scale components tagged for
 * browsing only): these are the complete, persona-assigned products the
 * quiz results, collection pills, and the app's dashboard coverage score
 * are actually demoed against. Every entry gets a `clearspec.benefit_line`
 * metafield (set by `seed-demo-data.js`); 4 of them (see
 * HERO_SPEC_TRANSLATIONS below) get real `clearspec.spec_translations`
 * written through the running app's Translator UI during the 10.4 QA pass
 * — not by this script — to prove the merchant-facing round-trip actually
 * works, not just that a metafield can be set by a script.
 *
 * Prices are plain USD, sized against the 6 STARTER_PERSONAS budget
 * ranges (routes/personas.js) — not the real-world prices in
 * computer-parts-catalog.js, which are priced against real components.
 *
 * Images: open-license photos from Wikimedia Commons, one per product —
 * see IMAGE_CREDITS below and docs/plans/task/hero-image-credits.md for
 * the full attribution table (title, photographer, license, source URL).
 * Downloaded locally before import; not committed to the repo (same
 * reasoning as computer-parts-catalog.js — they only need to exist once,
 * at import time).
 */

const IMAGES_ROOT =
  "C:\\Users\\Leoje\\AppData\\Local\\Temp\\claude\\c--Users-Leoje-Code-take-home-project\\1493435b-920d-41f7-a88f-f76f81b0487e\\scratchpad\\hero-images";

/** Human-readable Shopify `productType` per category slug. */
export const HERO_CATEGORY_LABELS = {
  computer: "Computer",
  monitor: "Monitor",
  keyboard: "Keyboard",
  mouse: "Mouse",
  headset: "Headset",
  webcam: "Webcam",
  gpu: "GPU",
  ram: "RAM",
  storage: "Storage",
};

/**
 * @typedef {{
 *   title: string,
 *   vendor: string,
 *   category: keyof typeof HERO_CATEGORY_LABELS,
 *   price: number,
 *   budgetTag: "low" | "mid" | "high",
 *   personaTags: string[],
 *   benefitLine: string,
 *   imagePath: string,
 *   imageCredit: string,
 * }} HeroProduct
 */

/** @type {HeroProduct[]} */
export const HERO_PRODUCTS = [
  {
    title: "Nomad Air 13",
    vendor: "Clearspec",
    category: "computer",
    price: 649,
    budgetTag: "low",
    personaTags: ["beginner", "student"],
    benefitLine: "Light enough to carry everywhere, fast enough for classes, browsing, and every homework tab you've got open.",
    imagePath: `${IMAGES_ROOT}\\01-nomad-air-13.jpg`,
    imageCredit: "HP 11 G2 Chromebook — Edoderoo, CC BY-SA 4.0, via Wikimedia Commons",
  },
  {
    title: "Voyager 14",
    vendor: "Clearspec",
    category: "computer",
    price: 899,
    budgetTag: "mid",
    personaTags: ["student", "teacher", "beginner"],
    benefitLine: "A dependable everyday laptop for classes, lesson planning, and video calls — no fuss, no slowdown.",
    imagePath: `${IMAGES_ROOT}\\02-voyager-14.jpg`,
    imageCredit: "MSI Gaming Laptop on wood floor — Kurt Kaiser, CC0 1.0, via Wikimedia Commons",
  },
  {
    title: "Atlas Pro 16",
    vendor: "Clearspec",
    category: "computer",
    price: 2199,
    budgetTag: "high",
    personaTags: ["architect", "video-editor"],
    benefitLine: "Runs Revit and SketchUp smoothly, even on big building models.",
    imagePath: `${IMAGES_ROOT}\\03-atlas-pro-16.jpg`,
    imageCredit: "HP ENVY 14 eb0001nx Laptop — Kskhh, CC BY-SA 4.0, via Wikimedia Commons",
  },
  {
    title: "Forge Tower",
    vendor: "Clearspec",
    category: "computer",
    price: 2499,
    budgetTag: "high",
    personaTags: ["gamer", "video-editor"],
    benefitLine: "Built for high frame rates at 1440p, no compromises.",
    imagePath: `${IMAGES_ROOT}\\04-forge-tower.png`,
    imageCredit: "Falcon Northwest Talon — Falcon Northwest, CC BY-SA 4.0, via Wikimedia Commons",
  },
  {
    title: "Trailhead Desktop",
    vendor: "Clearspec",
    category: "computer",
    price: 1099,
    budgetTag: "mid",
    personaTags: ["beginner", "teacher"],
    benefitLine: "A first build made simple — pre-assembled, upgradeable, and priced for a first PC.",
    imagePath: `${IMAGES_ROOT}\\05-trailhead-desktop.jpg`,
    imageCredit: "HP Compaq 7900 MT Desktop front — Bungle, CC BY-SA 4.0, via Wikimedia Commons",
  },
  {
    title: 'ClearView 24"',
    vendor: "Clearspec",
    category: "monitor",
    price: 179,
    budgetTag: "low",
    personaTags: ["student", "teacher", "beginner"],
    benefitLine: "Sharp, comfortable, and ready for study sessions, spreadsheets, and video calls.",
    imagePath: `${IMAGES_ROOT}\\06-clearview-24.jpg`,
    imageCredit: "Apple LED Cinema Display 24 inch monitor — Sgroey, CC BY-SA 4.0, via Wikimedia Commons",
  },
  {
    title: 'ClearView 27"',
    vendor: "Clearspec",
    category: "monitor",
    price: 349,
    budgetTag: "low",
    personaTags: ["architect", "video-editor", "gamer"],
    benefitLine: "Sharp enough for detail work, big enough to see the whole floor plan.",
    imagePath: `${IMAGES_ROOT}\\07-clearview-27.png`,
    imageCredit: "EIZO Foris FG2421 VGA computer monitor displaying test pattern — Lucasbosch, CC BY-SA 4.0, via Wikimedia Commons",
  },
  {
    title: "QuietType Keyboard",
    vendor: "Clearspec",
    category: "keyboard",
    price: 59,
    budgetTag: "low",
    personaTags: ["student", "teacher", "beginner"],
    benefitLine: "A quiet, comfortable typing feel for long study sessions or long shifts at the desk.",
    imagePath: `${IMAGES_ROOT}\\08-quiettype-keyboard.jpg`,
    imageCredit: "Varmillo's keyboard 1 — Varmilo.com, CC BY-SA 4.0, via Wikimedia Commons",
  },
  {
    title: "GlidePoint Mouse",
    vendor: "Clearspec",
    category: "mouse",
    price: 39,
    budgetTag: "low",
    personaTags: ["student", "beginner"],
    benefitLine: "Smooth, precise, and comfortable for hours of clicking through spreadsheets or slides.",
    imagePath: `${IMAGES_ROOT}\\09-glidepoint-mouse.jpg`,
    imageCredit: "A black wireless computer mouse — Pixloom, CC BY-SA 4.0, via Wikimedia Commons",
  },
  {
    title: "ClearVoice Headset",
    vendor: "Clearspec",
    category: "headset",
    price: 99,
    budgetTag: "low",
    personaTags: ["gamer", "teacher"],
    benefitLine: "Clear voice chat and a comfortable fit for long gaming or teaching sessions.",
    imagePath: `${IMAGES_ROOT}\\10-clearvoice-headset.jpg`,
    imageCredit: "RGB gaming headset on desk with ambient lighting — SankalpSasnur, CC0 1.0, via Wikimedia Commons",
  },
  {
    title: "FrameCatcher Webcam",
    vendor: "Clearspec",
    category: "webcam",
    price: 69,
    budgetTag: "low",
    personaTags: ["teacher", "student"],
    benefitLine: "Sharp, well-lit video calls and lectures — no more grainy laptop camera.",
    imagePath: `${IMAGES_ROOT}\\11-framecatcher-webcam.jpg`,
    imageCredit: "Webcam (Logitech c922) — Zsinytwiki, CC0 1.0, via Wikimedia Commons",
  },
  {
    title: "RadeonVision GPU",
    vendor: "Clearspec",
    category: "gpu",
    price: 549,
    budgetTag: "low",
    personaTags: ["architect", "video-editor", "gamer"],
    benefitLine: "A straightforward upgrade that makes renders, exports, and games noticeably faster.",
    imagePath: `${IMAGES_ROOT}\\12-radeonvision-gpu.jpg`,
    imageCredit: "ASUS NVIDIA GeForce 210 silent graphics card with HDMI — Joydeep, CC BY-SA 3.0, via Wikimedia Commons",
  },
  {
    title: "SwiftLane 32GB RAM Kit",
    vendor: "Clearspec",
    category: "ram",
    price: 129,
    budgetTag: "low",
    personaTags: ["architect", "video-editor"],
    benefitLine: "Keeps 30+ browser tabs and huge project files open without slowing down.",
    imagePath: `${IMAGES_ROOT}\\13-swiftlane-ram.jpg`,
    imageCredit: "Kingston DDR Memory Module — Matt Kieffer, CC BY-SA 2.0, via Wikimedia Commons",
  },
  {
    title: "RapidCore 1TB SSD",
    vendor: "Clearspec",
    category: "storage",
    price: 99,
    budgetTag: "low",
    personaTags: ["architect", "video-editor", "beginner"],
    benefitLine: "Boots in seconds and has room for years of project files.",
    imagePath: `${IMAGES_ROOT}\\14-rapidcore-ssd.jpg`,
    imageCredit: "2023 Dysk SSD Patriot P210 1TB — Jacek Halicki, CC BY-SA 4.0, via Wikimedia Commons",
  },
];

/**
 * 5 healthy personas, seeded straight into `persona_products` (bypassing
 * the ResourcePicker UI for speed/reliability — ~25 assignments across 5
 * personas isn't a realistic thing to click through by hand). Gamer is
 * deliberately left with just one assignment (below) so the dashboard
 * shows a live, unstaged alert; task10.4's QA pass fixes it through the
 * real Persona Editor UI, which is the flow that's actually meant to be
 * exercised end-to-end.
 *
 * Keyed by STARTER_PERSONAS name (routes/personas.js).
 */
export const HEALTHY_PERSONA_ASSIGNMENTS = {
  "Teen PC-Building Beginner": [
    { title: "Nomad Air 13", fitNote: "Light, simple, and hard to mess up — a safe first computer while you learn the ropes." },
    { title: "Voyager 14", fitNote: "Handles everything a first build needs to do day-to-day, no configuration headaches." },
    { title: "Trailhead Desktop", fitNote: "A pre-built tower that's easy to open up and upgrade later, once you're ready to build your own." },
    { title: "QuietType Keyboard", fitNote: "A comfortable, no-fuss keyboard to pair with your first setup." },
    { title: "GlidePoint Mouse", fitNote: "Reliable and comfortable for hours of tutorials and troubleshooting." },
  ],
  "Architecture Student": [
    { title: "Atlas Pro 16", fitNote: "Runs Revit and SketchUp smoothly, even on big building models." },
    { title: "RadeonVision GPU", fitNote: "The graphics headroom Revit and rendering workloads actually use." },
    { title: "SwiftLane 32GB RAM Kit", fitNote: "Keeps 30+ tabs and huge CAD files open without slowing down." },
    { title: "RapidCore 1TB SSD", fitNote: "Fast enough that huge project files open in seconds, not minutes." },
    { title: 'ClearView 27"', fitNote: "Sharp enough for detail work, big enough to see the whole floor plan." },
  ],
  "Video Editor": [
    { title: "Atlas Pro 16", fitNote: "A portable option that still keeps up with Premiere exports." },
    { title: "Forge Tower", fitNote: "Built for renders and exports that would choke a laptop." },
    { title: "RadeonVision GPU", fitNote: "Cuts render and export times noticeably." },
    { title: "SwiftLane 32GB RAM Kit", fitNote: "Keeps your timeline, previews, and browser open at once without stutter." },
    { title: "RapidCore 1TB SSD", fitNote: "Fast enough to scrub 4K footage without waiting on the drive." },
    { title: 'ClearView 27"', fitNote: "Color-accurate enough to trust what you see while editing." },
  ],
  "Everyday Student": [
    { title: "Nomad Air 13", fitNote: "Handles homework, video calls, and a browser full of tabs without slowing down." },
    { title: "Voyager 14", fitNote: "A dependable everyday laptop for classes and assignments — no fuss." },
    { title: "QuietType Keyboard", fitNote: "Comfortable for long typing sessions between classes." },
    { title: "GlidePoint Mouse", fitNote: "An easy add-on for laptop days at the library." },
    { title: 'ClearView 24"', fitNote: "A second screen that makes research and writing side-by-side easy." },
    { title: "FrameCatcher Webcam", fitNote: "Clear video for online classes and study group calls." },
  ],
  Teacher: [
    { title: "Voyager 14", fitNote: "Reliable for lesson planning, grading, and video calls — no surprises." },
    { title: "Trailhead Desktop", fitNote: "A simple, dependable desktop for the classroom or home office." },
    { title: "QuietType Keyboard", fitNote: "Quiet enough for a classroom, comfortable for grading marathons." },
    { title: "ClearVoice Headset", fitNote: "Clear audio for video calls with parents and students alike." },
    { title: "FrameCatcher Webcam", fitNote: "Sharp, well-lit video for remote lessons and parent-teacher calls." },
  ],
};

/**
 * Gamer is deliberately weak (task10.md 10.3: "Leave ONE persona
 * deliberately weak so the dashboard demos a live alert" — design §3's
 * own coverage-score example uses a gamer persona whose products don't
 * span its budget range). One cheap accessory, no computer: breadth and
 * budget-fit both tank, freshness stays perfect — a real, unstaged alert
 * on first load. Fixed live through the Persona Editor during 10.4.
 */
export const WEAK_PERSONA_ASSIGNMENTS = {
  Gamer: [
    { title: "ClearVoice Headset", fitNote: "A solid headset — but this persona still needs an actual gaming rig assigned." },
  ],
};

/**
 * 4 hero products written through the app's Translator UI during 10.4
 * (not by a script — task10.md 10.3: "spec translations (via the app!)").
 * Kept here so the live browser pass has the exact copy to type instead of
 * improvising it in the moment. Atlas Pro 16 and Forge Tower reuse the
 * exact lines from docs/plans/task/task3-demo-data.md for continuity with
 * the earlier manual seed.
 */
export const HERO_SPEC_TRANSLATIONS = {
  "Atlas Pro 16": [
    { specField: "GPU", technicalValue: "RTX 4060 8GB", plainEnglish: "Handles Revit, SketchUp, and Premiere renders without choking mid-project." },
    { specField: "RAM", technicalValue: "32GB DDR5", plainEnglish: "Keeps 30+ browser tabs and huge CAD files open without slowing down." },
    { specField: "Storage", technicalValue: "1TB NVMe SSD", plainEnglish: "Boots in seconds and has room for years of project files." },
  ],
  "Forge Tower": [
    { specField: "GPU", technicalValue: "RTX 4070 12GB", plainEnglish: "Runs modern games at high settings and 1440p without dropping frames." },
    { specField: "CPU", technicalValue: "Ryzen 7 8700X", plainEnglish: "Handles heavy multitasking — streaming, Discord, and the game itself — at once." },
  ],
  "Voyager 14": [
    { specField: "Processor", technicalValue: "Intel Core i5 (13th Gen)", plainEnglish: "Fast enough for a full course load of tabs, docs, and video calls without lag." },
    { specField: "RAM", technicalValue: "16GB", plainEnglish: "Multiple apps and browser tabs stay open together without the slowdown." },
    { specField: "Battery", technicalValue: "Up to 10 hours", plainEnglish: "Lasts a full day of classes on one charge." },
  ],
  "RadeonVision GPU": [
    { specField: "Graphics", technicalValue: "8GB GDDR6", plainEnglish: "A clear jump in frame rates for modern games at 1080p/1440p." },
    { specField: "Outputs", technicalValue: "HDMI 2.1 + DisplayPort 1.4a", plainEnglish: "Ready to drive a high refresh-rate monitor out of the box." },
  ],
};
