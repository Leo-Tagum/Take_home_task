/**
 * Shop-wide "recommended for you" highlight (docs/specs/storefront-quiz-
 * and-recommendation.md, story 3). Reads the recommendation the quiz saved
 * to localStorage and highlights any product card on the page whose tags
 * include that tier's product tag — works on Collection, Product, search
 * results, anywhere card-product.liquid renders, since it just scans for
 * the data-product-tags attribute rather than being wired into one template.
 *
 * Softened to brand tone (a badge + colored border), not the game-rarity
 * glow originally described — see APP_DECISIONS.md, "Highlight style".
 */
(function () {
  function getSavedRecommendation() {
    try {
      const raw = localStorage.getItem("pcAdvisorRecommendation");
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  const recommendation = getSavedRecommendation();
  if (!recommendation || !recommendation.productTag) return;

  document.querySelectorAll("[data-product-tags]").forEach(function (card) {
    const tags = (card.getAttribute("data-product-tags") || "")
      .split(",")
      .map(function (t) {
        return t.trim().toLowerCase();
      });

    if (!tags.includes(recommendation.productTag.toLowerCase())) return;
    if (card.classList.contains("pc-advisor-recommended")) return; // already tagged

    card.classList.add("pc-advisor-recommended");
    const badge = document.createElement("span");
    badge.className = "pc-advisor-recommended__badge";
    badge.textContent = "Recommended for you";
    card.prepend(badge);
  });
})();
