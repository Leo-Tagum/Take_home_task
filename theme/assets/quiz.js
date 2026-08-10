/**
 * Use-case quiz: reads the rules already embedded in the page (synced from
 * the admin app into a shop metafield — see APP_DECISIONS.md, "Theme <->
 * app connector"), matches client-side, and swaps between the question and
 * result steps. No fetch, no live network call per submission.
 *
 * Device-type routing is a link-only choice (docs/specs/storefront-quiz-
 * and-recommendation.md, decision #4): the recommendation content is the
 * same either way, only the "Shop now" collection link changes, built as
 * `${specTier}-laptop` / `${specTier}-desktop`.
 */
(function () {
  function escapeHtml(value) {
    if (value === undefined || value === null) return "";
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function capitalize(value) {
    if (!value) return "";
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function specRow(label, value) {
    if (!value) return "";
    return "<div class=\"quiz-result__spec\"><dt>" + escapeHtml(label) + "</dt><dd>" + escapeHtml(value) + "</dd></div>";
  }

  function buildResultHtml(rule) {
    const specs = rule.specSummary || {};
    const software = Array.isArray(rule.software) ? rule.software : [];
    const laptopUrl = "/collections/" + rule.specTier + "-laptop";
    const desktopUrl = "/collections/" + rule.specTier + "-desktop";

    const softwareCards = software
      .map(function (item) {
        return (
          "<div class=\"software-card\">" +
          "<p class=\"software-card__name\">" + escapeHtml(item.name) + "</p>" +
          "<p class=\"software-card__why\">" + escapeHtml(item.why) + "</p>" +
          "</div>"
        );
      })
      .join("");

    return (
      "<p class=\"quiz-result__eyebrow\">For: " + escapeHtml(rule.useCaseLabel) + "</p>" +
      "<p class=\"quiz-result__reason\">" + escapeHtml(rule.reason) + "</p>" +
      "<span class=\"quiz-result__tier\">" + escapeHtml(capitalize(rule.specTier)) + " tier</span>" +
      "<dl class=\"quiz-result__specs\">" +
      specRow("CPU", specs.cpu) + specRow("GPU", specs.gpu) + specRow("RAM", specs.ram) + specRow("Storage", specs.storage) +
      "</dl>" +
      "<div class=\"quiz-result__software\">" +
      "<h3>Recommended software</h3>" +
      "<div class=\"quiz-result__software-grid\">" + softwareCards + "</div>" +
      "</div>" +
      "<div class=\"quiz-result__cta\">" +
      "<a class=\"button button--primary\" href=\"" + laptopUrl + "\">Shop as Laptop</a>" +
      "<a class=\"button button--secondary\" href=\"" + desktopUrl + "\">Shop as Desktop</a>" +
      "</div>"
    );
  }

  function saveRecommendation(rule) {
    try {
      localStorage.setItem(
        "pcAdvisorRecommendation",
        JSON.stringify({
          useCase: rule.useCase,
          specTier: rule.specTier,
          productTag: rule.productTag,
          savedAt: Date.now(),
        })
      );
    } catch (err) {
      // localStorage unavailable (private browsing, etc.) — the shop-wide
      // highlight feature just won't apply; the quiz itself still works.
    }
  }

  function initQuiz(script) {
    const container = script.previousElementSibling;
    if (!container || !container.classList.contains("quiz")) return;

    let payload = null;
    try {
      payload = JSON.parse(script.textContent);
    } catch (err) {
      payload = null;
    }

    const rules = payload && Array.isArray(payload.rules) ? payload.rules : [];

    const introStep = container.querySelector('[data-quiz-step="intro"]');
    const resultStep = container.querySelector('[data-quiz-step="result"]');
    const emptyStep = container.querySelector('[data-quiz-step="empty"]');
    const optionsEl = container.querySelector("[data-quiz-options]");
    const resultContentEl = container.querySelector("[data-quiz-result-content]");
    const restartBtn = container.querySelector("[data-quiz-restart]");

    if (rules.length === 0) {
      introStep.hidden = true;
      emptyStep.hidden = false;
      return;
    }

    rules.forEach(function (rule) {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "quiz__option button button--secondary";
      option.textContent = rule.useCaseLabel;
      option.addEventListener("click", function () {
        resultContentEl.innerHTML = buildResultHtml(rule);
        resultStep.setAttribute("data-track", rule.track || "general");
        introStep.hidden = true;
        resultStep.hidden = false;
        saveRecommendation(rule);
        resultStep.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      optionsEl.appendChild(option);
    });

    if (restartBtn) {
      restartBtn.addEventListener("click", function () {
        resultStep.hidden = true;
        introStep.hidden = false;
      });
    }
  }

  document.querySelectorAll("[data-quiz-rules]").forEach(initQuiz);
})();
