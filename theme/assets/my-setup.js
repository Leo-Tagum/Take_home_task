/**
 * Clearspec — "My Setup" drawer (Task 5, light profile).
 *
 * A localStorage checklist across 6 fixed categories: computer, monitor,
 * keyboard, mouse, headset, webcam. No accounts, no backend. Wired via
 * event delegation on `document` so it works for "Add to My Setup"
 * buttons on product cards, the product page, and any future markup
 * (e.g. quiz results cards injected by assets/quiz.js) without needing
 * to re-bind listeners each time the DOM changes.
 *
 * Everything the drawer shows is derived from `state` and re-painted by
 * renderDrawer() — no code anywhere reaches into the DOM to patch a
 * single slot in place, so the drawer can never drift out of sync with
 * localStorage.
 *
 * The category list + labels are read off the markup in
 * snippets/setup-drawer.liquid (`data-setup-slot` / `data-setup-slot-label`)
 * rather than duplicated here, so that snippet stays the one place that
 * defines "what are the 6 categories."
 */

(function () {
  var drawerEl = document.querySelector('[data-setup-drawer]');
  if (!drawerEl) return;

  var STORAGE_KEY = 'clearspec:setup';
  var PERSONA_STORAGE_KEY = 'clearspec:persona';

  var DRAWER_TRANSITION_MS = 360; // matches .setup-drawer's CSS transition (350ms) + margin
  var TOAST_HOLD_MS = 2400;
  var TOAST_TRANSITION_MS = 260;
  var PEEK_HOLD_MS = 900;

  function storageSupported() {
    try {
      var probeKey = '__clearspec_setup_probe__';
      window.localStorage.setItem(probeKey, '1');
      window.localStorage.removeItem(probeKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  // Design doc §4: localStorage unavailable (private mode, disabled
  // storage) → every "Add"/"My Setup" trigger hides itself and the rest
  // of the site carries on unaffected. One CSS class, driven by a
  // selector list in base.css, so it also covers buttons that don't
  // exist yet (e.g. quiz results cards fetched later).
  if (!storageSupported()) {
    document.documentElement.classList.add('no-setup-storage');
    return;
  }

  var toastEl = document.querySelector('[data-setup-toast]');
  var progressEl = drawerEl.querySelector('[data-setup-progress]');
  var countEl = document.querySelector('[data-setup-count]');
  var addAllBtn = drawerEl.querySelector('[data-setup-add-all]');
  var slotEls = Array.prototype.slice.call(drawerEl.querySelectorAll('[data-setup-slot]'));

  var CATEGORIES = [];
  var CATEGORY_LABELS = {};
  slotEls.forEach(function (slotEl) {
    var key = slotEl.dataset.setupSlot;
    CATEGORIES.push(key);
    CATEGORY_LABELS[key] = slotEl.dataset.setupSlotLabel || key;
  });

  var state = {};
  CATEGORIES.forEach(function (category) {
    state[category] = null;
  });
  (function hydrateState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var saved = raw ? JSON.parse(raw) : {};
      CATEGORIES.forEach(function (category) {
        if (saved && saved[category]) state[category] = saved[category];
      });
    } catch (error) {
      // Corrupt JSON from a previous version — start clean instead of
      // throwing on every render.
    }
  })();

  function persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      // Storage became unavailable mid-session (quota, private mode
      // toggling) — state still holds for this page view.
    }
  }

  function readPersona() {
    try {
      return window.localStorage.getItem(PERSONA_STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function categoryUrl(category, personaSuffix) {
    return '/collections/' + encodeURIComponent(category) + personaSuffix;
  }

  function filledSlotMarkup(category, label, item) {
    var thumb = item.image
      ? '<img src="' + escapeHtml(item.image) + '" alt="" loading="lazy">'
      : '<span class="setup-drawer__slot-thumb--placeholder" aria-hidden="true"></span>';

    return (
      '<div class="setup-drawer__slot-body is-filled">' +
        '<a class="setup-drawer__slot-thumb" href="' + escapeHtml(item.url) + '" tabindex="-1" aria-hidden="true">' + thumb + '</a>' +
        '<div class="setup-drawer__slot-info">' +
          '<span class="setup-drawer__slot-label">' + escapeHtml(label) + '</span>' +
          '<a class="setup-drawer__slot-title" href="' + escapeHtml(item.url) + '">' + escapeHtml(item.title) + '</a>' +
        '</div>' +
        '<button type="button" class="setup-drawer__slot-remove" data-setup-remove="' + escapeHtml(category) + '" aria-label="Remove ' + escapeHtml(item.title) + ' from My Setup">' +
          '<span aria-hidden="true">&times;</span>' +
        '</button>' +
      '</div>'
    );
  }

  function emptySlotMarkup(category, label, personaSuffix) {
    return (
      '<div class="setup-drawer__slot-body is-empty">' +
        '<span class="setup-drawer__slot-label">' + escapeHtml(label) + '</span>' +
        '<a class="setup-drawer__slot-link" href="' + escapeHtml(categoryUrl(category, personaSuffix)) + '">Not picked yet — see options →</a>' +
      '</div>'
    );
  }

  function renderDrawer() {
    var persona = readPersona();
    var personaSuffix = persona ? '/persona-' + persona : '';
    var filledCount = 0;

    slotEls.forEach(function (slotEl) {
      var category = slotEl.dataset.setupSlot;
      var label = CATEGORY_LABELS[category] || category;
      var item = state[category];
      if (item) {
        filledCount += 1;
        slotEl.innerHTML = filledSlotMarkup(category, label, item);
      } else {
        slotEl.innerHTML = emptySlotMarkup(category, label, personaSuffix);
      }
    });

    if (progressEl) progressEl.textContent = filledCount + ' of ' + CATEGORIES.length + ' covered';

    if (countEl) {
      if (filledCount > 0) {
        countEl.textContent = filledCount;
        countEl.hidden = false;
      } else {
        countEl.hidden = true;
      }
    }

    // Nothing saved yet → nothing to add, same "disabled with a reason"
    // spirit as the tracker button rather than a dead-feeling click.
    if (addAllBtn) addAllBtn.disabled = filledCount === 0;
  }

  function updateCartNudge() {
    var nudgeEl = document.querySelector('[data-setup-nudge]');
    if (!nudgeEl) return; // not on the cart page

    var textEl = nudgeEl.querySelector('[data-setup-nudge-text]');
    var eyebrowEl = nudgeEl.querySelector('[data-setup-nudge-eyebrow]');
    if (!textEl) return;

    var lineItems = document.querySelectorAll('[data-line-item]');
    var cartCategories = {};
    Array.prototype.forEach.call(lineItems, function (row) {
      if (row.dataset.category) cartCategories[row.dataset.category] = true;
    });

    var anySaved = CATEGORIES.some(function (category) {
      return !!state[category];
    });

    // Nothing saved yet and the cart alone doesn't cover anything either
    // → point at the quiz instead of listing "missing: everything."
    if (!anySaved && Object.keys(cartCategories).length === 0 && lineItems.length > 0) {
      if (eyebrowEl) eyebrowEl.textContent = 'Building a full setup?';
      textEl.innerHTML = 'Take the 30-second quiz and we\'ll match you with a computer, monitor, and accessories that fit. <a href="/pages/find-your-setup">Take the quiz →</a>';
      return;
    }

    if (eyebrowEl) eyebrowEl.textContent = 'Your setup so far';

    var persona = readPersona();
    var personaSuffix = persona ? '/persona-' + persona : '';
    var covered = [];
    var missing = [];

    CATEGORIES.forEach(function (category) {
      var label = CATEGORY_LABELS[category] || category;
      if (state[category] || cartCategories[category]) {
        covered.push(label);
      } else {
        missing.push({ category: category, label: label });
      }
    });

    var html = covered
      .map(function (label) {
        return '<span class="setup-nudge__covered">✓ ' + escapeHtml(label) + '</span>';
      })
      .join(' ');

    if (missing.length) {
      html += (html ? ' <span class="setup-nudge__divider">·</span> ' : '') + 'Missing: ';
      html += missing
        .map(function (entry) {
          return '<a href="' + escapeHtml(categoryUrl(entry.category, personaSuffix)) + '">' + escapeHtml(entry.label) + '</a>';
        })
        .join(', ');
    }

    textEl.innerHTML = html;
  }

  function renderAll() {
    renderDrawer();
    updateCartNudge();
  }

  // ---- Drawer open/close -------------------------------------------------

  var lastFocused = null;
  var peekTimer = null;
  var isPeeking = false;

  function endPeek() {
    drawerEl.classList.remove('is-peeking');
    window.setTimeout(function () {
      isPeeking = false;
      drawerEl.removeAttribute('inert');
      if (drawerEl.open && !drawerEl.classList.contains('is-open')) drawerEl.close();
    }, DRAWER_TRANSITION_MS);
  }

  function peekDrawer() {
    if (drawerEl.classList.contains('is-open')) return; // already fully open, nothing to peek at

    window.clearTimeout(peekTimer);
    if (!isPeeking) {
      isPeeking = true;
      drawerEl.show();
      drawerEl.setAttribute('inert', ''); // visible sliver only — not meant to steal focus/interaction
      void drawerEl.offsetWidth; // force layout so the slide-in transitions instead of snapping
      drawerEl.classList.add('is-peeking');
    }
    peekTimer = window.setTimeout(endPeek, PEEK_HOLD_MS);
  }

  function openDrawer(trigger) {
    if (drawerEl.classList.contains('is-open')) return; // already open

    window.clearTimeout(peekTimer);
    if (isPeeking) {
      isPeeking = false;
      drawerEl.classList.remove('is-peeking');
      drawerEl.removeAttribute('inert');
    }
    if (drawerEl.open) drawerEl.close(); // showModal() throws if already open non-modally

    lastFocused = trigger || document.activeElement;
    drawerEl.showModal();
    void drawerEl.offsetWidth;
    drawerEl.classList.add('is-open');
    document.documentElement.classList.add('setup-drawer-locked');
  }

  function closeDrawer() {
    if (!drawerEl.classList.contains('is-open')) return;
    drawerEl.classList.remove('is-open');
    document.documentElement.classList.remove('setup-drawer-locked');
    window.setTimeout(function () {
      if (drawerEl.open) drawerEl.close();
      if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
    }, DRAWER_TRANSITION_MS);
  }

  // Esc: the dialog fires 'cancel' natively — intercept so the panel can
  // slide out instead of vanishing instantly.
  drawerEl.addEventListener('cancel', function (event) {
    event.preventDefault();
    closeDrawer();
  });

  // showModal() already contains focus (the rest of the page is inert, so
  // Tab can't reach it), but wrap-around at the boundaries is inconsistent
  // across engines: Tab from the last control can land on <body> — a
  // silent, unstyled stop — before cycling back in on the *next* Tab.
  // Belt-and-suspenders: wrap explicitly so Tab/Shift+Tab always lands on
  // a real control, verified against Chromium via agent-browser.
  function focusableInDrawer() {
    return Array.prototype.filter.call(
      drawerEl.querySelectorAll('a[href], button:not([disabled])'),
      function (el) {
        return el.offsetParent !== null;
      }
    );
  }

  drawerEl.addEventListener('keydown', function (event) {
    if (event.key !== 'Tab') return;
    var focusable = focusableInDrawer();
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  // A click that lands on the dialog element itself (not one of its
  // children, which fully cover its content box) is a click on the
  // ::backdrop — the standard "click outside to close" pattern for
  // <dialog>.
  drawerEl.addEventListener('click', function (event) {
    if (event.target === drawerEl) closeDrawer();
  });

  // ---- Toast --------------------------------------------------------------

  var toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    window.clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;
    void toastEl.offsetWidth;
    toastEl.classList.add('is-visible');
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('is-visible');
      window.setTimeout(function () {
        toastEl.hidden = true;
      }, TOAST_TRANSITION_MS);
    }, TOAST_HOLD_MS);
  }

  // ---- Mutations ------------------------------------------------------------

  function handleAdd(button) {
    var category = button.dataset.category;
    if (!category || CATEGORIES.indexOf(category) === -1) return;

    var previous = state[category];
    var isSameProduct = previous && previous.handle === button.dataset.handle;

    state[category] = {
      handle: button.dataset.handle || '',
      title: button.dataset.title || '',
      url: button.dataset.url || '#',
      image: button.dataset.image || '',
      variantId: button.dataset.variantId || '',
    };

    persist();
    renderAll();

    var label = (CATEGORY_LABELS[category] || category).toLowerCase();
    if (isSameProduct) {
      // Nothing changed, but silence here reads exactly like the "click it,
      // nothing happens" bug this feature has already been mistaken for
      // once (see snippets/product-tracker-button.liquid) — a toast
      // confirms the click landed, even though there's nothing new to peek at.
      showToast('Already saved as your ' + label);
    } else {
      showToast((previous ? 'Swapped your ' : 'Added your ') + label);
      peekDrawer();
    }
  }

  function handleRemove(category) {
    if (!category || !state[category]) return;
    state[category] = null;
    persist();
    renderAll();
  }

  function handleClear() {
    var hadAny = CATEGORIES.some(function (category) {
      return !!state[category];
    });
    if (!hadAny) return;
    CATEGORIES.forEach(function (category) {
      state[category] = null;
    });
    persist();
    renderAll();
  }

  // Shopify's Ajax Cart API adds every line in one request and fails the
  // whole batch atomically if any variant is invalid/sold out — no partial
  // adds to reconcile. Items saved before data-variant-id existed on the
  // tracker button (or a since-deleted product) simply have no variantId
  // and are skipped rather than sent, same "reason, not silence" spirit as
  // the disabled tracker button — the toast below says so when it happens.
  function handleAddAllToCart(button) {
    var savedCount = CATEGORIES.filter(function (category) {
      return !!state[category];
    }).length;

    var items = CATEGORIES
      .map(function (category) {
        return state[category];
      })
      .filter(function (item) {
        return item && item.variantId;
      })
      .map(function (item) {
        return { id: item.variantId, quantity: 1 };
      });

    if (items.length === 0) {
      showToast(
        savedCount === 0
          ? 'Nothing saved to My Setup yet.'
          : "Those saved items don't have cart info yet — reopen them and save again."
      );
      return;
    }

    if (button) button.disabled = true;

    fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: items }),
    })
      .then(function (response) {
        return response.json().then(function (body) {
          if (!response.ok) throw new Error(body.description || "Couldn't add those to cart.");
          return fetch('/cart.js');
        });
      })
      .then(function (response) {
        return response.json();
      })
      .then(function (cart) {
        var countEl = document.querySelector('.site-header__cart-count');
        if (countEl) countEl.textContent = cart.item_count;

        var message = items.length === 1 ? '1 item added to cart' : items.length + ' items added to cart';
        if (items.length < savedCount) message += ' — the rest need re-saving first.';
        showToast(message);
      })
      .catch(function (error) {
        showToast(error.message || "Couldn't add those to cart — try again.");
      })
      .then(function () {
        if (button) button.disabled = false;
      });
  }

  document.addEventListener('click', function (event) {
    var openTrigger = event.target.closest('[data-setup-open]');
    if (openTrigger) {
      event.preventDefault();
      openDrawer(openTrigger);
      return;
    }

    if (event.target.closest('[data-setup-close]')) {
      closeDrawer();
      return;
    }

    var addTrigger = event.target.closest('[data-setup-add]');
    if (addTrigger) {
      handleAdd(addTrigger);
      return;
    }

    var removeTrigger = event.target.closest('[data-setup-remove]');
    if (removeTrigger) {
      handleRemove(removeTrigger.dataset.setupRemove);
      return;
    }

    var addAllTrigger = event.target.closest('[data-setup-add-all]');
    if (addAllTrigger) {
      handleAddAllToCart(addAllTrigger);
      return;
    }

    if (event.target.closest('[data-setup-clear]')) {
      handleClear();
    }
  });

  renderAll();
})();
