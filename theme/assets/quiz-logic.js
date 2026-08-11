/**
 * Clearspec — Profession Finder quiz, pure answer→tag logic.
 *
 * Deliberately kept separate from quiz.js (which owns DOM/state/fetch
 * wiring) so `mapAnswersToTags` stays a plain, dependency-free function:
 * Task 10's vitest suite imports this file directly in Node
 * (`require('../assets/quiz-logic.js').mapAnswersToTags`), and quiz.js
 * loads it as a browser global via `window.ClearspecQuiz`. Same function,
 * two environments — see the export guard at the bottom.
 */

/**
 * @param {{ persona?: string|null, mobility?: string|null, budget?: string|null }} answers
 * @returns {string[]} product tags to filter/recommend by, skipping any
 *   question the shopper hasn't answered — never a broken filter URL from
 *   a missing tag.
 */
function mapAnswersToTags(answers) {
  var tags = [];
  if (!answers) return tags;

  if (answers.persona) tags.push(answers.persona);
  if (answers.mobility) tags.push(answers.mobility);
  if (answers.budget) tags.push(answers.budget);

  return tags;
}

/**
 * Shopify's collection tag-URL filtering matches against a handleized tag
 * (lowercase, non-alphanumeric runs collapsed to a single hyphen — see
 * sections/collection-grid.liquid for the server-side equivalent using
 * Liquid's `handle` filter). Quiz results are fetched client-side, so this
 * is the JS-side version of the same algorithm.
 *
 * @param {string} value
 * @returns {string}
 */
function handleizeTag(value) {
  return (value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { mapAnswersToTags: mapAnswersToTags, handleizeTag: handleizeTag };
}

if (typeof window !== 'undefined') {
  window.ClearspecQuiz = window.ClearspecQuiz || {};
  window.ClearspecQuiz.mapAnswersToTags = mapAnswersToTags;
  window.ClearspecQuiz.handleizeTag = handleizeTag;
}
