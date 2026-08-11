/**
 * Clearspec — shoppable hotspot explorer. Shared by
 * sections/anatomy-explorer.liquid and sections/setup-explorer.liquid;
 * markup lives in snippets/hotspot-figure.liquid.
 *
 * One tooltip element per figure, repositioned per dot (task 6.2): content
 * rides on each dot's data-* attributes, so the tooltip never drifts out of
 * sync with the blocks the merchant configured.
 *
 * Input rules:
 *   - hover / keyboard focus  → tooltip beside the dot (flips near edges)
 *   - mouse click / Enter     → straight to the dot's collection
 *   - touch: first tap only opens the tooltip; its "Shop …" link navigates
 *
 * Persona twist: if the quiz stored a persona (localStorage, same guarded
 * access as assets/my-setup.js), plain /collections/<handle> links become
 * /collections/<handle>/persona-<slug> and the "Recommended for you" pill
 * shows. Anything else — deep links, storage unavailable — silently plain.
 */
(function () {
  // Both sections emit a <script> tag for this file; when they share a page
  // (the Build-a-PC template) the second execution must be a no-op.
  if (window.ClearspecHotspot) return;
  window.ClearspecHotspot = true;

  var PERSONA_STORAGE_KEY = 'clearspec:persona';
  var EDGE = 12; // min px between tooltip and viewport edge
  var GAP = 10; // px between dot and tooltip

  function getPersona() {
    try {
      return window.localStorage.getItem(PERSONA_STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  // Same algorithm as quiz-logic.js's handleizeTag — inlined so this file
  // doesn't depend on quiz assets being loaded on the page.
  function handleize(value) {
    return (value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  /**
   * Only bare collection URLs get the persona suffix — a link that already
   * carries a tag path, query, or anchor is left exactly as the merchant
   * wrote it.
   */
  function shopUrl(link, persona) {
    if (!persona) return link;
    if (!/^\/collections\/[a-z0-9-]+\/?$/i.test(link)) return link;
    return link.replace(/\/+$/, '') + '/persona-' + handleize(persona);
  }

  function initRoot(root) {
    var stage = root.querySelector('.hotspot__stage');
    var tooltip = root.querySelector('[data-hotspot-tooltip]');
    var titleEl = root.querySelector('[data-hotspot-title]');
    var plainEl = root.querySelector('[data-hotspot-plain]');
    var specEl = root.querySelector('[data-hotspot-spec]');
    var personaEl = root.querySelector('[data-hotspot-persona]');
    var linkEl = root.querySelector('[data-hotspot-link]');
    var dots = root.querySelectorAll('[data-hotspot-dot]');
    if (!stage || !tooltip || dots.length === 0) return;

    var openDot = null;

    function hide() {
      if (!openDot) return;
      openDot.setAttribute('aria-expanded', 'false');
      openDot = null;
      tooltip.hidden = true;
    }

    function show(dot) {
      if (openDot === dot) return;
      if (openDot) openDot.setAttribute('aria-expanded', 'false');
      openDot = dot;
      dot.setAttribute('aria-expanded', 'true');

      var link = dot.getAttribute('data-link') || '';
      var url = link ? shopUrl(link, getPersona()) : '';
      var plain = dot.getAttribute('data-plain') || '';
      var spec = dot.getAttribute('data-spec') || '';

      titleEl.textContent = dot.getAttribute('data-title') || '';
      plainEl.textContent = plain;
      plainEl.hidden = plain === '';
      specEl.textContent = spec;
      specEl.hidden = spec === '';
      // The pill only shows when the persona actually changed the URL.
      personaEl.hidden = !(url && url !== link);
      linkEl.hidden = url === '';
      if (url) linkEl.setAttribute('href', url);

      position(dot);
    }

    function position(dot) {
      tooltip.hidden = false; // must be measurable before reading its rect
      var stageRect = stage.getBoundingClientRect();
      var dotRect = dot.getBoundingClientRect();
      var tipRect = tooltip.getBoundingClientRect();
      var viewportWidth = document.documentElement.clientWidth;
      var viewportHeight = window.innerHeight;

      // Stage-local coordinates; prefer the dot's right side, flip left when
      // the tooltip would cross the viewport's right edge.
      var dotLeft = dotRect.left - stageRect.left;
      var dotTop = dotRect.top - stageRect.top;
      var left = dotLeft + dotRect.width + GAP;
      if (stageRect.left + left + tipRect.width > viewportWidth - EDGE) {
        left = dotLeft - tipRect.width - GAP;
      }
      if (stageRect.left + left < EDGE) {
        left = EDGE - stageRect.left;
      }

      var top = dotTop - 8;
      var maxTop = viewportHeight - EDGE - stageRect.top - tipRect.height;
      if (top > maxTop) top = maxTop;
      var minTop = Math.min(EDGE - stageRect.top, dotTop);
      if (top < minTop) top = minTop;

      tooltip.style.left = left + 'px';
      tooltip.style.top = top + 'px';
    }

    Array.prototype.forEach.call(dots, function (dot) {
      // click can't always tell us its input type (older Safari), so trail
      // the last pointerdown; keydown clears it so keyboard Enter after a
      // touch tap isn't misread as touch.
      var pointerType = '';
      dot.addEventListener('pointerdown', function (event) {
        pointerType = event.pointerType;
      });
      dot.addEventListener('keydown', function () {
        pointerType = '';
      });

      dot.addEventListener('pointerenter', function (event) {
        if (event.pointerType === 'mouse') show(dot);
      });
      dot.addEventListener('focus', function () {
        show(dot);
      });

      dot.addEventListener('click', function (event) {
        var type = typeof event.pointerType === 'string' && event.pointerType !== ''
          ? event.pointerType
          : pointerType;
        var link = dot.getAttribute('data-link');
        if (type === 'touch' || !link) {
          show(dot);
          return;
        }
        window.location.href = shopUrl(link, getPersona());
      });
    });

    // Leaving the figure (dots AND tooltip live inside the stage, so moving
    // from dot to tooltip link keeps it open) or tabbing out closes it.
    stage.addEventListener('pointerleave', hide);
    root.addEventListener('focusout', function (event) {
      if (!root.contains(event.relatedTarget)) hide();
    });
    root.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') hide();
    });
    document.addEventListener('pointerdown', function (event) {
      if (!root.contains(event.target)) hide();
    });
    window.addEventListener('resize', hide);
  }

  var roots = document.querySelectorAll('[data-hotspot-root]');
  Array.prototype.forEach.call(roots, initRoot);
})();
