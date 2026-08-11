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

  function padIndex(n) {
    return n < 10 ? "0" + n : String(n);
  }

  // Row-meta glyphs: a plain arrow (default) that morphs into a checkmark on
  // selection. Both live in the DOM at all times and cross-fade via CSS
  // (.quiz__option--selected) -- no innerHTML swap needed on click.
  var ARROW_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13.5M13 6l6.5 6-6.5 6"/></svg>';
  var CHECK_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4.5 4.5L20 7"/></svg>';

  // How long the selected row holds its confirmed state before the section
  // transitions to the result -- long enough to register as "we saw your
  // choice," short enough not to feel like a stall (brief calls for
  // 180-300ms interaction transitions; this is a deliberate beat on top of
  // that, not a loading delay).
  var SELECT_HOLD_MS = 380;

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
    const pathsLabelEl = container.querySelector("[data-quiz-paths-label]");
    const resultContentEl = container.querySelector("[data-quiz-result-content]");
    const restartBtn = container.querySelector("[data-quiz-restart]");

    if (rules.length === 0) {
      introStep.hidden = true;
      emptyStep.hidden = false;
      return;
    }

    if (pathsLabelEl) {
      pathsLabelEl.textContent =
        rules.length + (rules.length === 1 ? " path" : " paths") + " — choose one";
    }

    function showResult(rule) {
      resultContentEl.innerHTML = buildResultHtml(rule);
      resultStep.setAttribute("data-track", rule.track || "general");
      resultContentEl.classList.remove("is-visible");
      introStep.hidden = true;
      resultStep.hidden = false;
      // Double rAF: let the browser paint the pre-transition (opacity: 0)
      // state on one frame before adding the class that animates it on the
      // next -- adding the class in the same frame as unhiding skips the
      // transition entirely in most browsers.
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          resultContentEl.classList.add("is-visible");
        });
      });
      saveRecommendation(rule);
      resultStep.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    rules.forEach(function (rule, index) {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "quiz__option";
      option.setAttribute("data-track", rule.track || "general");
      option.innerHTML =
        '<span class="quiz__option-index" aria-hidden="true">' + padIndex(index + 1) + "</span>" +
        '<span class="quiz__option-body">' +
        '<span class="quiz__option-name">' + escapeHtml(rule.useCaseLabel) + "</span>" +
        '<span class="quiz__option-descriptor">' + escapeHtml(truncate(rule.reason, 90)) + "</span>" +
        "</span>" +
        '<span class="quiz__option-meta" aria-hidden="true">' +
        '<span class="quiz__option-arrow">' + ARROW_ICON + "</span>" +
        '<span class="quiz__option-check">' + CHECK_ICON + "</span>" +
        "</span>";
      option.addEventListener("click", function () {
        if (optionsEl.classList.contains("is-locked")) return;
        optionsEl.classList.add("is-locked");
        optionsEl.querySelectorAll(".quiz__option").forEach(function (el) {
          el.disabled = true;
        });
        option.classList.add("quiz__option--selected");
        window.setTimeout(function () {
          showResult(rule);
        }, SELECT_HOLD_MS);
      });
      optionsEl.appendChild(option);
    });

    if (restartBtn) {
      restartBtn.addEventListener("click", function () {
        resultStep.hidden = true;
        introStep.hidden = false;
        optionsEl.classList.remove("is-locked");
        optionsEl.querySelectorAll(".quiz__option").forEach(function (el) {
          el.disabled = false;
          el.classList.remove("quiz__option--selected");
        });
      });
    }
  }

  document.querySelectorAll("[data-quiz-rules]").forEach(initQuiz);
})();
