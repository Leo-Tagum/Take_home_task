/**
 * Clearspec — Profession Finder quiz (standout feature #1).
 *
 * DOM + state wiring only; the pure answer→tag mapping lives in
 * quiz-logic.js (loaded before this file — see sections/quiz.liquid).
 *
 * Flow: 3 questions, one `data-step` shown at a time → on finish, save the
 * persona (+ budget) to localStorage, fetch product cards for the
 * persona-filtered collection via the Section Rendering API, narrow to 3
 * (preferring the shopper's budget), render. Every failure path (fetch
 * error, zero products, localStorage unavailable) degrades to a friendly
 * fallback — never a blank screen.
 */

(function () {
  var root = document.querySelector('[data-quiz]');
  if (!root) return;

  var quizLogic = window.ClearspecQuiz || {};
  var mapAnswersToTags = quizLogic.mapAnswersToTags || function () {
    return [];
  };
  var handleizeTag = quizLogic.handleizeTag || function (value) {
    return (value || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };

  var PERSONA_STORAGE_KEY = 'clearspec:persona';
  var BUDGET_STORAGE_KEY = 'clearspec:budget';

  // Which numeric step asks each question, and where each step goes next/back.
  var STEP_FOR_QUESTION = { persona: '1', mobility: '2', budget: '3' };
  var NEXT_STEP = { '1': '2', '2': '3', '3': 'results' };
  var PREV_STEP = { '2': '1', '3': '2' };
  var SELECT_DELAY_MS = 220; // Let the click's visual feedback register before advancing.

  var state = { persona: null, mobility: null, budget: null };

  var dots = root.querySelectorAll('[data-progress-dot]');
  var resultsGrid = root.querySelector('[data-quiz-results-grid]');
  var loadingEl = root.querySelector('[data-quiz-loading]');
  var noteEl = root.querySelector('[data-quiz-note]');
  var fallbackEl = root.querySelector('[data-quiz-fallback]');
  var actionsEl = root.querySelector('[data-quiz-actions]');
  var seeAllLink = root.querySelector('[data-quiz-see-all]');

  function updateProgress(step) {
    var stepNumber = parseInt(step, 10);
    Array.prototype.forEach.call(dots, function (dot, index) {
      var dotStep = index + 1;
      dot.classList.toggle('is-current', dotStep === stepNumber);
      dot.classList.toggle('is-done', stepNumber > dotStep);
    });
  }

  function goToStep(step) {
    root.dataset.step = step;
    if (step !== 'results') updateProgress(step);
  }

  function resetQuiz() {
    state = { persona: null, mobility: null, budget: null };
    Array.prototype.forEach.call(root.querySelectorAll('[data-quiz-answer].is-selected'), function (btn) {
      btn.classList.remove('is-selected');
    });
    goToStep('1');
  }

  function selectAnswer(answerBtn) {
    var question = answerBtn.dataset.question;
    state[question] = answerBtn.dataset.value;

    var group = answerBtn.closest('.quiz-options');
    if (group) {
      Array.prototype.forEach.call(group.querySelectorAll('[data-quiz-answer]'), function (btn) {
        btn.classList.toggle('is-selected', btn === answerBtn);
      });
    }

    window.setTimeout(function () {
      var next = NEXT_STEP[STEP_FOR_QUESTION[question]];
      if (next === 'results') {
        finish();
      } else {
        goToStep(next);
      }
    }, SELECT_DELAY_MS);
  }

  function persistPersonaAndBudget() {
    try {
      if (state.persona) window.localStorage.setItem(PERSONA_STORAGE_KEY, state.persona.replace('persona:', ''));
      if (state.budget) window.localStorage.setItem(BUDGET_STORAGE_KEY, state.budget.replace('budget:', ''));
    } catch (error) {
      // localStorage unavailable (private mode, disabled storage) — the
      // quiz still completes and links out, personalization silently off.
    }
  }

  function finish() {
    goToStep('results');
    persistPersonaAndBudget();

    loadingEl.hidden = false;
    noteEl.hidden = true;
    fallbackEl.hidden = true;
    actionsEl.hidden = true;
    resultsGrid.innerHTML = '';

    var tags = mapAnswersToTags(state);
    var personaTag = state.persona || tags[0] || '';
    var personaHandle = handleizeTag(personaTag);

    if (!personaHandle) {
      renderResults([], personaHandle);
      return;
    }

    fetch('/collections/all/' + personaHandle + '?section_id=quiz-results')
      .then(function (response) {
        if (!response.ok) throw new Error('Quiz results request failed: ' + response.status);
        return response.text();
      })
      .then(function (html) {
        var wrapper = document.createElement('div');
        wrapper.innerHTML = html;
        var cards = Array.prototype.slice.call(wrapper.querySelectorAll('.product-card'));
        renderResults(cards, personaHandle);
      })
      .catch(function () {
        renderResults([], personaHandle);
      });
  }

  function renderResults(cards, personaHandle) {
    loadingEl.hidden = true;

    if (cards.length === 0) {
      fallbackEl.hidden = false;
      actionsEl.hidden = true;
      return;
    }

    var budgetSlug = state.budget ? state.budget.replace('budget:', '') : null;
    var budgetMatches = budgetSlug
      ? cards.filter(function (card) {
          return card.dataset.budget === budgetSlug;
        })
      : [];

    var chosen;
    if (budgetMatches.length >= 3) {
      chosen = budgetMatches.slice(0, 3);
      noteEl.hidden = true;
    } else {
      chosen = cards.slice(0, 3);
      noteEl.hidden = false;
    }

    chosen.forEach(function (card) {
      resultsGrid.appendChild(card);
    });

    if (seeAllLink) seeAllLink.href = '/collections/all/' + personaHandle;
    actionsEl.hidden = false;
  }

  root.addEventListener('click', function (event) {
    var answerBtn = event.target.closest('[data-quiz-answer]');
    if (answerBtn) {
      selectAnswer(answerBtn);
      return;
    }

    if (event.target.closest('[data-quiz-back]')) {
      var prev = PREV_STEP[root.dataset.step];
      if (prev) goToStep(prev);
      return;
    }

    if (event.target.closest('[data-quiz-retake]')) {
      resetQuiz();
    }
  });

  goToStep('1');
})();
