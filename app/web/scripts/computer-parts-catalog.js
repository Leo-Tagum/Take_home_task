// @ts-check
/**
 * Real computer-parts catalog for import into Shopify — plain data, no
 * Shopify/DB imports, so it's easy to review or hand-edit before running
 * `import-computer-parts.js`. Tier is bucketed per category, not globally,
 * since a "Balanced" CPU and a "Balanced" GPU sit at very different price
 * points. `personaTags` map tier → 2-3 of the app's 6 persona slugs
 * (theme/snippets/persona-label.liquid): beginner, student, teacher, gamer,
 * architect, video-editor.
 *
 * Prices are in PHP (₱), researched against real Philippine retailers
 * (DataBlitz, EasyPC, PCX, PCWORX, PriceMe, Netcodex — Aug 2026) — NOT a
 * flat USD→PHP conversion. Two items came back well above a naive FX
 * conversion of the original USD estimates: DDR5 RAM and the Samsung 990
 * Pro NVMe SSD, both reflecting a real 2025-2026 memory/NAND price spike —
 * worth knowing if these get re-derived later. Requires the Shopify store's
 * currency to actually be set to PHP (Settings → Store details) or these
 * numbers will display with the wrong currency symbol.
 *
 * Source images live outside the repo, in the user's local folder:
 *   C:\Users\Leoje\Downloads\computer\computer parts\<subfolder>\<file>
 */

const PARTS_ROOT = "C:\\Users\\Leoje\\Downloads\\computer\\computer parts";

/** Human-readable Shopify `productType` per category slug. */
export const CATEGORY_LABELS = {
  cpu: "CPU",
  gpu: "GPU",
  case: "Case",
  storage: "Storage",
  psu: "PSU",
  ram: "RAM",
  cooler: "Cooler",
  fan: "Fan",
};

/**
 * @typedef {{
 *   title: string,
 *   vendor: string,
 *   category: keyof typeof CATEGORY_LABELS,
 *   tier: "Starter" | "Balanced" | "Performance",
 *   price: number,
 *   budgetTag: "low" | "mid" | "high",
 *   personaTags: string[],
 *   imagePaths: string[],
 * }} CatalogEntry
 */

/** @type {CatalogEntry[]} */
export const COMPUTER_PARTS_CATALOG = [
  // ---- CPU ----
  {
    title: "AMD Ryzen 5 5600 6-Core 12-Thread",
    vendor: "AMD",
    category: "cpu",
    tier: "Starter",
    price: 7430, // DataBlitz-anchored (PriceMe lowest-offer)
    budgetTag: "low",
    personaTags: ["beginner", "student", "teacher"],
    imagePaths: [`${PARTS_ROOT}\\cpu\\AMD Ryzen 5 5600 6-Core 12-Thread.webp`],
  },
  {
    title: "Intel Core i3-13100F 3.4GHz",
    vendor: "Intel",
    category: "cpu",
    tier: "Starter",
    price: 4650, // PriceMe lowest-offer
    budgetTag: "low",
    personaTags: ["beginner", "student", "teacher"],
    imagePaths: [`${PARTS_ROOT}\\cpu\\Intel Core I3 13100f 3.4ghz Cpu.webp`],
  },
  {
    title: "Intel Core i5-13400 2.5GHz",
    vendor: "Intel",
    category: "cpu",
    tier: "Balanced",
    price: 13999, // PCWORX/Netcodex range ₱12,300-16,550
    budgetTag: "mid",
    personaTags: ["teacher", "gamer", "architect"],
    imagePaths: [`${PARTS_ROOT}\\cpu\\Intel Core i5-13400 2.5ghz Cpu.webp`],
  },
  {
    title: "Intel Core i7-14700 Desktop Processor (20-Core)",
    vendor: "Intel",
    category: "cpu",
    tier: "Performance",
    price: 21995, // estimated from i7-14700K ₱24,750-26,895 (non-K runs lower)
    budgetTag: "high",
    personaTags: ["gamer", "architect", "video-editor"],
    imagePaths: [
      `${PARTS_ROOT}\\cpu\\Intel Core i7-14700 Desktop Processor 20 cores up to 5.4 GHz.webp`,
    ],
  },
  {
    title: "Intel Core i9-14900K Desktop Processor",
    vendor: "Intel",
    category: "cpu",
    tier: "Performance",
    price: 30995, // DataBlitz ₱30,795 / cash price ₱30,500
    budgetTag: "high",
    personaTags: ["architect", "video-editor", "gamer"],
    imagePaths: [`${PARTS_ROOT}\\cpu\\Intel Core i9-14900K Desktop Processor.webp`],
  },

  // ---- GPU ----
  {
    title: "ASUS RTX 3050 DUAL OC 6GB Graphics Card",
    vendor: "ASUS",
    category: "gpu",
    tier: "Starter",
    price: 11995, // ASUS Dual 8GB ₱12,995 anchor; 6GB variant priced a bit under
    budgetTag: "low",
    personaTags: ["beginner", "student"],
    imagePaths: [`${PARTS_ROOT}\\gpu\\ASUS RTX 3050 DUAL OC 6GB Graphics Card.webp`],
  },
  {
    title: "Gigabyte NVIDIA GeForce RTX 3050 Graphics Card",
    vendor: "Gigabyte",
    category: "gpu",
    tier: "Starter",
    price: 11495,
    budgetTag: "low",
    personaTags: ["beginner", "student"],
    imagePaths: [`${PARTS_ROOT}\\gpu\\Gigabyte NVIDIA GeForce RTX 3050 Graphic Card.webp`],
  },
  {
    title: "Gigabyte AMD Radeon RX 7600 Gaming OC 8GB",
    vendor: "Gigabyte",
    category: "gpu",
    tier: "Balanced",
    price: 21995, // Asrock/Sapphire RX 7600 8GB range ₱20,750-22,795
    budgetTag: "mid",
    personaTags: ["gamer", "teacher"],
    imagePaths: [
      `${PARTS_ROOT}\\gpu\\Gigabyte AMD Radeon RX 7600 Gaming OC 8GB GDDR6 Graphics Card.webp`,
    ],
  },
  {
    title: "Gigabyte GeForce RTX 5060 Gaming OC 8GB",
    vendor: "Gigabyte",
    category: "gpu",
    tier: "Balanced",
    price: 22995, // RTX 5060 8GB range ₱19,495-24,695
    budgetTag: "mid",
    personaTags: ["gamer", "architect"],
    imagePaths: [
      `${PARTS_ROOT}\\gpu\\Gigabyte GeForce RTX 5060 Gaming OC 8GB GDDR7 Graphics Card.webp`,
    ],
  },
  {
    title: "Gigabyte GeForce RTX 5060 Ti EAGLE OC 8GB",
    vendor: "Gigabyte",
    category: "gpu",
    tier: "Performance",
    price: 28995, // SRP ₱25,999 to ASUS Prime ₱34,000; EAGLE OC sits mid-AIB
    budgetTag: "high",
    personaTags: ["gamer", "architect", "video-editor"],
    imagePaths: [
      `${PARTS_ROOT}\\gpu\\Gigabyte GeForce RTX 5060 Ti EAGLE OC 8GB Graphics Card.webp`,
    ],
  },

  // ---- Case ----
  {
    title: "Cooler Master MasterBox Q300L",
    vendor: "Cooler Master",
    category: "case",
    tier: "Starter",
    price: 2995, // PriceMe lowest-offer
    budgetTag: "low",
    personaTags: ["beginner", "student"],
    imagePaths: [`${PARTS_ROOT}\\cpu case\\Cooler Master MasterBox Q300L.webp`],
  },
  {
    title: "Coolman Reyna M-ATX PC Case",
    vendor: "Coolman",
    category: "case",
    tier: "Starter",
    price: 1995, // estimated — generic/local budget case brand
    budgetTag: "low",
    personaTags: ["beginner", "student"],
    imagePaths: [`${PARTS_ROOT}\\cpu case\\Coolman Reyna M-ATX PC Case.webp`],
  },
  {
    title: "MSI MAG Pano M110A Micro-ATX Gaming Chassis",
    vendor: "MSI",
    category: "case",
    tier: "Balanced",
    price: 4995, // estimated — typical mid-tier mesh-front gaming case in PH
    budgetTag: "mid",
    personaTags: ["teacher", "gamer"],
    imagePaths: [`${PARTS_ROOT}\\cpu case\\Msi pag pano m110a Micro-atx Gaming Chassis.webp`],
  },
  {
    title: "Cooler Master MasterBox TD500 Mesh V2 Mid-Tower PC Case",
    vendor: "Cooler Master",
    category: "case",
    tier: "Balanced",
    price: 4795, // estimated — popular mid-tower, similar PH bracket to Q300L+premium
    budgetTag: "mid",
    personaTags: ["gamer", "architect"],
    // NOTE: source filename is truncated ("...Mid-Tower P.webp") — verify
    // against the actual image before committing.
    imagePaths: [
      `${PARTS_ROOT}\\cpu case\\Cooler Master Masterbox TD500 Mesh V2 Mid-Tower P.webp`,
    ],
  },

  // ---- Storage ----
  {
    title: "Kingston A400 SATA SSD",
    vendor: "Kingston",
    category: "storage",
    tier: "Starter",
    price: 1995, // 240GB ₱1,595 / 960GB ₱9,999 anchors — mid-capacity estimate
    budgetTag: "low",
    personaTags: ["beginner", "student"],
    imagePaths: [`${PARTS_ROOT}\\storage\\Kingston A400 SATA.webp`],
  },
  {
    title: "Seagate Barracuda 3TB HDD",
    vendor: "Seagate",
    category: "storage",
    tier: "Balanced",
    price: 3995, // estimated — typical desktop 3TB HDD bracket in PH
    budgetTag: "mid",
    personaTags: ["teacher", "video-editor"],
    imagePaths: [`${PARTS_ROOT}\\storage\\Seagate st3000dm007 Barracuda 3TB.webp`],
  },
  {
    title: "Samsung 990 Pro 1TB NVMe SSD",
    vendor: "Samsung",
    category: "storage",
    tier: "Performance",
    price: 16495, // Game One ₱15,995-16,995 — reflects 2025-26 NAND price spike
    budgetTag: "high",
    personaTags: ["video-editor", "architect", "gamer"],
    imagePaths: [
      `${PARTS_ROOT}\\storage\\Samsung 990 Pro 1TB.png`,
      `${PARTS_ROOT}\\storage\\Samsung 990 Pro 1TB.webp`,
    ],
  },

  // ---- PSU ----
  {
    title: "Inplay Computer Power Supply 450W",
    vendor: "Inplay",
    category: "psu",
    tier: "Starter",
    price: 1295, // estimated — generic/OEM 450W bracket
    budgetTag: "low",
    personaTags: ["beginner", "student"],
    imagePaths: [`${PARTS_ROOT}\\psu\\Inplay Computer Power Supply 450W.webp`],
  },
  {
    title: "MSI MAG A750BN 750W 80+ Bronze Power Supply",
    vendor: "MSI",
    category: "psu",
    tier: "Balanced",
    price: 4795, // MSI MAG A750GL (gold) ₱5,295 anchor — bronze runs a bit under
    budgetTag: "mid",
    personaTags: ["gamer", "architect"],
    // Dedup note: this exact image also exists under cpu cooler\ — that copy
    // is a misfile and is intentionally not referenced anywhere.
    imagePaths: [
      `${PARTS_ROOT}\\psu\\MSI mag a750bn Non-Modular Power Supply 750W Power 80 PLUS Bronze Certified.webp`,
    ],
  },

  // ---- RAM ----
  {
    title: "Patriot Viper Venom 16GB",
    vendor: "Patriot",
    category: "ram",
    tier: "Starter",
    price: 5495, // estimated — mid DDR5 bracket, below premium RGB kits
    budgetTag: "low",
    personaTags: ["beginner", "student"],
    imagePaths: [`${PARTS_ROOT}\\ram\\Patriot Viper Venom 16GB.webp`],
  },
  {
    title: "G.Skill Trident Z5 RGB DDR5 RAM 16GB",
    vendor: "G.Skill",
    category: "ram",
    tier: "Balanced",
    price: 8995, // within DDR5-16GB PH range ₱8,650-18,900 — reflects DDR5 price spike
    budgetTag: "mid",
    personaTags: ["gamer", "architect"],
    imagePaths: [`${PARTS_ROOT}\\ram\\G.Skill Trident Z5 RGB DDR5 RAM - 16GB.webp`],
  },

  // ---- Cooler ----
  {
    title: "DeepCool AK400",
    vendor: "DeepCool",
    category: "cooler",
    tier: "Starter",
    price: 1295, // DataBlitz/EasyPC ₱1,250-1,395
    budgetTag: "low",
    personaTags: ["beginner", "student"],
    // Dedup note: this exact image also exists under cpu cooler\ (byte-
    // identical) — using the case fan\ copy since that's the only path this
    // file lives at without a second, equally-valid source; the cpu cooler\
    // copy is intentionally not referenced to avoid creating it twice.
    imagePaths: [`${PARTS_ROOT}\\case fan\\DeepCool AK400.jpg`],
  },
  {
    title: "Cooler Master Hyper 212 Spectrum V3",
    vendor: "Cooler Master",
    category: "cooler",
    tier: "Balanced",
    price: 2495, // estimated — classic budget-mid air cooler bracket in PH
    budgetTag: "mid",
    personaTags: ["teacher", "gamer"],
    imagePaths: [`${PARTS_ROOT}\\cpu cooler\\Cooler Master Hyper 212 Spectrum V3.webp`],
  },

  // ---- Fan ----
  {
    title: "Redragon GCF012 Case Fan",
    vendor: "Redragon",
    category: "fan",
    tier: "Starter",
    price: 395, // estimated — budget single case fan
    budgetTag: "low",
    personaTags: ["beginner", "student"],
    imagePaths: [`${PARTS_ROOT}\\case fan\\Redragon GCF012.webp`],
  },
];
