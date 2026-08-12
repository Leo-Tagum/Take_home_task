/**
 * Use-case advisor: two steps (persona, then budget tier), matched against
 * the rules embedded in the page (synced from the admin app into a shop
 * metafield — see APP_DECISIONS.md, "Theme <-> app connector"). Matches
 * client-side, no fetch, no live network call per submission.
 *
 * Matching is persona + budget tier together (APP_DECISIONS.md, "Persona +
 * budget tier matching" — revisited from the original persona-only design).
 * A merchant isn't required to fill every persona x tier combination, so an
 * exact-match miss falls back to the nearest tier that persona *does* have,
 * rather than a dead end — the result panel says so plainly when that
 * happens, it never pretends the fallback was what was asked for.
 *
 * Device-type routing is a link-only choice (docs/specs/storefront-quiz-
 * and-recommendation.md, decision #4): the recommendation content is the
 * same either way, only the "Shop now" collection link changes, built as
 * `${specTier}-laptop` / `${specTier}-desktop`.
 */
(function () {
  var SPEC_TIERS = [
    { slug: 'starter', label: 'Just getting started' },
    { slug: 'balanced', label: 'Solid all-rounder' },
    { slug: 'performance', label: 'Serious performance' },
    { slug: 'pro', label: 'No compromises' },
  ];

  function tierLabel(slug) {
    var tier = SPEC_TIERS.filter(function (t) { return t.slug === slug; })[0];
    return tier ? tier.label : slug;
  }

  function tierIndex(slug) {
    for (var i = 0; i < SPEC_TIERS.length; i++) {
      if (SPEC_TIERS[i].slug === slug) return i;
    }
    return -1;
  }

  function escapeHtml(value) {
    if (value === undefined || value === null) return '';
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function capitalize(value) {
    if (!value) return '';
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  function truncate(value, max) {
    if (!value) return '';
    return value.length > max ? value.slice(0, max - 1).trimEnd() + '…' : value;
  }

  function padIndex(n) {
    return n < 10 ? '0' + n : String(n);
  }

  var ARROW_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h13.5M13 6l6.5 6-6.5 6"/></svg>';
  var CHECK_ICON =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4.5 4.5L20 7"/></svg>';

  // How long the selected row holds its confirmed state before advancing —
  // long enough to register as "we saw your choice," short enough not to
  // feel like a stall (150-300ms is the usual micro-interaction range; this
  // is a deliberate beat on top of that, not a loading delay).
  var SELECT_HOLD_MS = 320;

  function specRow(label, value) {
    if (!value) return '';
    return '<tr><th>' + escapeHtml(label) + '</th><td>' + escapeHtml(value) + '</td></tr>';
  }

  function buildResultHtml(row, requestedTierSlug) {
    var specs = row.specSummary || {};
    var software = Array.isArray(row.software) ? row.software : [];
    var laptopUrl = '/collections/' + row.specTier + '-laptop';
    var desktopUrl = '/collections/' + row.specTier + '-desktop';

    var fallbackNote = '';
    if (requestedTierSlug && requestedTierSlug !== row.specTier) {
      fallbackNote =
        '<p class="quiz-result__fallback">Closest match — ' +
        escapeHtml(row.useCaseLabel) +
        ' isn\'t set up at the "' +
        escapeHtml(tierLabel(requestedTierSlug)) +
        '" level yet, so here\'s the nearest one that is.</p>';
    }

    var softwareCards = software
      .map(function (item) {
        return (
          '<div class="software-card">' +
          '<p class="software-card__name">' + escapeHtml(item.name) + '</p>' +
          '<p class="software-card__why">' + escapeHtml(item.why) + '</p>' +
          '</div>'
        );
      })
      .join('');

    return (
      '<p class="pb-eyebrow">For — ' + escapeHtml(row.useCaseLabel) + ' / ' + escapeHtml(tierLabel(row.specTier)) + '</p>' +
      fallbackNote +
      '<p class="quiz-result__reason">' + escapeHtml(row.reason) + '</p>' +
      '<span class="quiz-result__tier">' + escapeHtml(capitalize(row.specTier)) + ' tier</span>' +
      '<table class="pb-spec-table quiz-result__specs">' +
      specRow('CPU', specs.cpu) + specRow('GPU', specs.gpu) + specRow('RAM', specs.ram) + specRow('Storage', specs.storage) +
      '</table>' +
      (softwareCards
        ? '<div class="quiz-result__software">' +
          '<h3>Recommended software</h3>' +
          '<div class="quiz-result__software-grid">' + softwareCards + '</div>' +
          '</div>'
        : '') +
      '<div class="quiz-result__cta">' +
      '<a class="button" href="' + laptopUrl + '">Shop as Laptop</a>' +
      '<a class="button button--secondary" href="' + desktopUrl + '">Shop as Desktop</a>' +
      '</div>'
    );
  }

  function saveRecommendation(row) {
    try {
      localStorage.setItem(
        'pcAdvisorRecommendation',
        JSON.stringify({
          useCase: row.useCase,
          specTier: row.specTier,
          productTag: row.productTag,
          savedAt: Date.now(),
        })
      );
    } catch (err) {
      // localStorage unavailable (private browsing, etc.) — the shop-wide
      // highlight feature just won't apply; the quiz itself still works.
    }
  }

  /**
   * Picks the row to show for (persona, requestedTier): exact match if the
   * merchant has one, else the row whose tier is numerically closest —
   * ties broken toward the lower tier (cheaper is a safer default guess
   * than more expensive when we're already guessing).
   */
  function matchRow(personaRows, requestedTierSlug) {
    var exact = personaRows.filter(function (r) { return r.specTier === requestedTierSlug; })[0];
    if (exact) return exact;

    var requestedIdx = tierIndex(requestedTierSlug);
    var best = null;
    var bestDistance = Infinity;
    personaRows.forEach(function (row) {
      var distance = Math.abs(tierIndex(row.specTier) - requestedIdx);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = row;
      }
    });
    return best;
  }

  function initQuiz(root) {
    var scriptTag = root.querySelector('[data-quiz-rules]');
    var payload = null;
    try {
      payload = JSON.parse(scriptTag.textContent);
    } catch (err) {
      payload = null;
    }
    var rules = Array.isArray(payload) ? payload : [];

    var personaStep = root.querySelector('[data-quiz-step="persona"]');
    var budgetStep = root.querySelector('[data-quiz-step="budget"]');
    var resultStep = root.querySelector('[data-quiz-step="result"]');
    var emptyStep = root.querySelector('[data-quiz-step="empty"]');
    var personaOptionsEl = root.querySelector('[data-quiz-persona-options]');
    var budgetOptionsEl = root.querySelector('[data-quiz-budget-options]');
    var pathsLabelEl = root.querySelector('[data-quiz-paths-label]');
    var resultContentEl = root.querySelector('[data-quiz-result-content]');
    var restartBtn = root.querySelector('[data-quiz-restart]');
    var backBtn = root.querySelector('[data-quiz-back]');

    if (rules.length === 0) {
      personaStep.hidden = true;
      emptyStep.hidden = false;
      return;
    }

    // Group rows by persona, preserving first-seen order for option display.
    var personaOrder = [];
    var personaRows = {};
    rules.forEach(function (row) {
      if (!personaRows[row.useCase]) {
        personaRows[row.useCase] = [];
        personaOrder.push(row.useCase);
      }
      personaRows[row.useCase].push(row);
    });

    if (pathsLabelEl) {
      var count = personaOrder.length;
      pathsLabelEl.textContent = count + (count === 1 ? ' path' : ' paths') + ' — choose one';
    }

    function representativeRow(rows) {
      return rows.filter(function (r) { return r.specTier === 'balanced'; })[0] || rows[0];
    }

    function goToStep(step) {
      personaStep.hidden = step !== 'persona';
      budgetStep.hidden = step !== 'budget';
      resultStep.hidden = step !== 'result';
    }

    function showResult(persona, requestedTierSlug) {
      var rows = personaRows[persona];
      var row = matchRow(rows, requestedTierSlug);
      resultContentEl.innerHTML = buildResultHtml(row, requestedTierSlug);
      resultStep.setAttribute('data-track', row.track || 'general');
      resultContentEl.classList.remove('is-visible');
      goToStep('result');
      // Double rAF: let the browser paint the pre-transition (opacity: 0)
      // state on one frame before adding the class that animates it on the
      // next -- adding the class in the same frame as unhiding skips the
      // transition entirely in most browsers.
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          resultContentEl.classList.add('is-visible');
        });
      });
      saveRecommendation(row);
      resultStep.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    var selectedPersona = null;

    personaOrder.forEach(function (persona, index) {
      var rows = personaRows[persona];
      var repRow = representativeRow(rows);
      var option = document.createElement('button');
      option.type = 'button';
      option.className = 'quiz__option';
      option.setAttribute('data-track', repRow.track || 'general');
      option.innerHTML =
        '<span class="quiz__option-index pb-mono" aria-hidden="true">' + padIndex(index + 1) + '</span>' +
        '<span class="quiz__option-body">' +
        '<span class="quiz__option-name">' + escapeHtml(repRow.useCaseLabel) + '</span>' +
        '<span class="quiz__option-descriptor">' + escapeHtml(truncate(repRow.reason, 90)) + '</span>' +
        '</span>' +
        '<span class="quiz__option-meta" aria-hidden="true">' +
        '<span class="quiz__option-arrow">' + ARROW_ICON + '</span>' +
        '<span class="quiz__option-check">' + CHECK_ICON + '</span>' +
        '</span>';
      option.addEventListener('click', function () {
        if (personaOptionsEl.classList.contains('is-locked')) return;
        personaOptionsEl.classList.add('is-locked');
        personaOptionsEl.querySelectorAll('.quiz__option').forEach(function (el) { el.disabled = true; });
        option.classList.add('quiz__option--selected');
        window.setTimeout(function () {
          selectedPersona = persona;
          goToStep('budget');
          personaOptionsEl.classList.remove('is-locked');
          personaOptionsEl.querySelectorAll('.quiz__option').forEach(function (el) {
            el.disabled = false;
            el.classList.remove('quiz__option--selected');
          });
        }, SELECT_HOLD_MS);
      });
      personaOptionsEl.appendChild(option);
    });

    SPEC_TIERS.forEach(function (tier, index) {
      var option = document.createElement('button');
      option.type = 'button';
      option.className = 'quiz__option quiz__option--budget';
      option.innerHTML =
        '<span class="quiz__option-index pb-mono" aria-hidden="true">' + padIndex(index + 1) + '</span>' +
        '<span class="quiz__option-body"><span class="quiz__option-name">' + escapeHtml(tier.label) + '</span></span>' +
        '<span class="quiz__option-meta" aria-hidden="true">' +
        '<span class="quiz__option-arrow">' + ARROW_ICON + '</span>' +
        '<span class="quiz__option-check">' + CHECK_ICON + '</span>' +
        '</span>';
      option.addEventListener('click', function () {
        if (!selectedPersona || budgetOptionsEl.classList.contains('is-locked')) return;
        budgetOptionsEl.classList.add('is-locked');
        budgetOptionsEl.querySelectorAll('.quiz__option').forEach(function (el) { el.disabled = true; });
        option.classList.add('quiz__option--selected');
        window.setTimeout(function () {
          showResult(selectedPersona, tier.slug);
          budgetOptionsEl.classList.remove('is-locked');
          budgetOptionsEl.querySelectorAll('.quiz__option').forEach(function (el) {
            el.disabled = false;
            el.classList.remove('quiz__option--selected');
          });
        }, SELECT_HOLD_MS);
      });
      budgetOptionsEl.appendChild(option);
    });

    if (backBtn) {
      backBtn.addEventListener('click', function () {
        goToStep('persona');
      });
    }

    if (restartBtn) {
      restartBtn.addEventListener('click', function () {
        selectedPersona = null;
        goToStep('persona');
      });
    }
  }

  document.querySelectorAll('[data-quiz]').forEach(initQuiz);
})();
