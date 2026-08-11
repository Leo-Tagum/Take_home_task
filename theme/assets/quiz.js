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

  function truncate(value, max) {
    if (!value) return "";
    return value.length > max ? value.slice(0, max - 1).trimEnd() + "…" : value;
  }

  /**
   * Bespoke line icons for the quiz option cards, one per known persona
   * slug, with a track-level fallback for any persona a merchant adds later
   * that isn't in this hand-picked set — the quiz never blocks on a missing
   * icon, it just falls back to something reasonable for the track.
   */
  var PERSONA_ICONS = {
    "visual-artist":
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2C6.48 2 2 6.03 2 11c0 3.31 2.69 5 5 5h1.5a1.5 1.5 0 0 1 1.5 1.5c0 .83-.5 1.17-.5 2 0 1.1 1.34 2.5 2.5 2.5 5.52 0 10-4.48 10-10S17.52 2 12 2Z"/><circle cx="7.5" cy="10.5" r="1.1"/><circle cx="11" cy="7" r="1.1"/><circle cx="15.5" cy="8" r="1.1"/><circle cx="17" cy="12.5" r="1.1"/></svg>',
    "architecture-student":
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 13.6 6"/><circle cx="12" cy="4.5" r="1.3"/><path d="M12 6 5.5 20h4.5"/><path d="M12 6l6.5 14H14"/><path d="M9.3 15h5.4"/></svg>',
    "engineering-student":
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.6"/><path d="M12 3.5v2.3M12 18.2v2.3M20.5 12h-2.3M5.8 12H3.5M17.7 6.3l-1.6 1.6M7.9 16.1l-1.6 1.6M17.7 17.7l-1.6-1.6M7.9 7.9 6.3 6.3"/></svg>',
    teacher:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12.5V17c0 1.1 2.69 2 6 2s6-.9 6-2v-4.5"/><path d="M22 10v5.5"/></svg>',
    "computer-science-student":
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18 3 12l6-6"/><path d="M15 6l6 6-6 6"/></svg>',
    hobbyist:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="8" width="20" height="10" rx="5"/><path d="M7 11v4M5 13h4"/><circle cx="16" cy="11.5" r="1"/><circle cx="18.5" cy="14" r="1"/></svg>',
  };

  var TRACK_ICONS = {
    creative: PERSONA_ICONS["visual-artist"],
    engineering: PERSONA_ICONS["engineering-student"],
    gaming: PERSONA_ICONS.hobbyist,
    business:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="12" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M2.5 12h19"/></svg>',
    general:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/></svg>',
  };

  function getOptionIcon(rule) {
    return PERSONA_ICONS[rule.useCase] || TRACK_ICONS[rule.track] || TRACK_ICONS.general;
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
      option.className = "quiz__option";
      option.setAttribute("data-track", rule.track || "general");
      option.innerHTML =
        '<span class="quiz__option-icon" aria-hidden="true">' + getOptionIcon(rule) + "</span>" +
        '<span class="quiz__option-label">' + escapeHtml(rule.useCaseLabel) + "</span>" +
        '<span class="quiz__option-hint">' + escapeHtml(truncate(rule.reason, 70)) + "</span>";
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
