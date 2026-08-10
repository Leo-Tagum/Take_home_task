// @ts-check
// Seeds starter rules for the six personas (see APP_DECISIONS.md, "Results
// UX") for every shop currently in the `shops` table. Idempotent — skips a
// persona that already has a rule for that shop, so it's safe to re-run.
import { and, eq } from "drizzle-orm";
import { db } from "./client.js";
import { shops, rules } from "./schema.js";
import { createRule } from "../services/rulesService.js";

const SEED_RULES = /** @type {const} */ ([
  {
    useCaseSlug: "visual-artist",
    useCaseLabel: "Visual Artist",
    track: "creative",
    specTier: "performance",
    reasonPlain: "Handles Photoshop layers and Procreate exports without slowdown.",
    specSummary: {
      cpu: "Fast enough to keep filters and brushes responsive",
      gpu: "Smooth canvas zooming and color-accurate rendering",
      ram: "Plenty of headroom for large, multi-layer files",
      storage: "Room for a growing library of high-res artwork",
    },
    productTag: "tier-performance",
    softwareRecommendations: [
      { name: "Photoshop", why: "Layer-heavy editing stays smooth" },
      { name: "Procreate", why: "Fast export on large canvases" },
      { name: "Lightroom", why: "Batch photo edits without lag" },
    ],
  },
  {
    useCaseSlug: "architecture-student",
    useCaseLabel: "Architecture Student",
    track: "engineering",
    specTier: "performance",
    reasonPlain: "Handles Revit and Twinmotion comfortably.",
    specSummary: {
      cpu: "Keeps up with complex building models",
      gpu: "Handles real-time 3D viewport and rendering",
      ram: "Multitask between drafting and rendering without lag",
      storage: "Fast load times for large project files",
    },
    productTag: "tier-performance",
    softwareRecommendations: [
      { name: "Revit", why: "Smooth with large building models" },
      { name: "Twinmotion", why: "Real-time rendering keeps up" },
      { name: "AutoCAD", why: "Precise drafting without stutter" },
    ],
  },
  {
    useCaseSlug: "engineering-student",
    useCaseLabel: "Engineering Student",
    track: "engineering",
    specTier: "performance",
    reasonPlain: "Runs CAD simulations without freezing mid-project.",
    specSummary: {
      cpu: "Handles simulation and analysis workloads",
      gpu: "Smooth 3D modeling and rendering",
      ram: "Comfortable with multiple engineering tools open at once",
      storage: "Enough space for project files and datasets",
    },
    productTag: "tier-performance",
    softwareRecommendations: [
      { name: "SolidWorks", why: "Handles assemblies without stutter" },
      { name: "MATLAB", why: "Runs simulations at full speed" },
      { name: "AutoCAD", why: "Precise, responsive drafting" },
    ],
  },
  {
    useCaseSlug: "teacher",
    useCaseLabel: "Teacher",
    track: "general",
    specTier: "starter",
    reasonPlain: "Handles video calls, grading apps, and presentations smoothly.",
    specSummary: {
      cpu: "Comfortable for everyday multitasking",
      gpu: "Smooth video calls and presentation slides",
      ram: "Keep grading tools and a video call open together",
      storage: "Enough room for lesson materials and files",
    },
    productTag: "tier-starter",
    softwareRecommendations: [
      { name: "Google Workspace", why: "Docs, sheets, and slides stay fast" },
      { name: "Zoom", why: "Reliable video calls without lag" },
      { name: "Canva", why: "Quick, smooth lesson design" },
    ],
  },
  {
    useCaseSlug: "computer-science-student",
    useCaseLabel: "Computer Science Student",
    track: "engineering",
    specTier: "balanced",
    reasonPlain: "Compiles code and runs local dev environments without lag.",
    specSummary: {
      cpu: "Fast builds and compiling",
      gpu: "Fine for coding, capable enough for the occasional ML experiment",
      ram: "Run an IDE, a browser, and containers side by side",
      storage: "Room for multiple projects and dev tools",
    },
    productTag: "tier-balanced",
    softwareRecommendations: [
      { name: "VS Code", why: "Snappy even with several projects open" },
      { name: "Docker", why: "Local containers run smoothly" },
      { name: "Android Studio", why: "Emulator runs without choking the system" },
    ],
  },
  {
    useCaseSlug: "hobbyist",
    useCaseLabel: "Hobbyist",
    track: "general",
    specTier: "starter",
    reasonPlain: "Plenty for browsing, streaming, and everyday use.",
    specSummary: {
      cpu: "Smooth everyday performance",
      gpu: "Handles video and photos with ease",
      ram: "Comfortable multitasking for everyday apps",
      storage: "Enough space for photos, music, and downloads",
    },
    productTag: "tier-starter",
    softwareRecommendations: [
      { name: "Chrome", why: "Fast, smooth browsing" },
      { name: "Spotify", why: "Uninterrupted streaming" },
    ],
  },
]);

async function seed() {
  const allShops = await db.select().from(shops);

  if (allShops.length === 0) {
    console.log("No shops found — install the app on a dev store first, then re-run this seed.");
    return;
  }

  for (const shop of allShops) {
    let inserted = 0;
    let skipped = 0;

    for (const rule of SEED_RULES) {
      const [existing] = await db
        .select()
        .from(rules)
        .where(and(eq(rules.shopId, shop.id), eq(rules.useCaseSlug, rule.useCaseSlug)));

      if (existing) {
        skipped++;
        continue;
      }

      await createRule(shop.id, rule, "seed-script");
      inserted++;
    }

    console.log(`${shop.shop}: ${inserted} rule(s) seeded, ${skipped} already present.`);
  }

  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
