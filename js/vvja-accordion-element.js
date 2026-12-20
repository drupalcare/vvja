/**
 * @file
 * VvjaAccordionElement — `<vvja-accordion>` custom element.
 *
 * Extends `Drupal.Vvj.ElementBase` from `vvj_core` for the standard
 * lifecycle (lazy IntersectionObserver hydration, AbortController-tracked
 * listeners, reduced-motion awareness, View Transitions helper, `vvj:*`
 * CustomEvent dispatch). The base class + shared helpers are pulled from
 * the `Drupal.Vvj` namespace — Drupal core's cross-file sharing pattern —
 * with load order guaranteed by the `vvja` library's `dependencies:`.
 *
 * The element IS the outer accordion wrapper — the `class="vvja"`
 * markup hasn't moved, just the tag name changed from `<div>` to
 * `<vvja-accordion>`. Theme overrides targeting `.vvja` keep working.
 *
 * Public methods exposed for `Drupal.vvja.*` API delegation:
 *   - openPanel(panelIndex)
 *   - closePanel(panelIndex)
 *   - togglePanel(panelIndex)
 *   - getOpenPanels()
 *   - getTotalPanels()
 *
 * @license SPDX-License-Identifier: GPL-2.0-or-later
 */

// phpcs:disable Drupal.NamingConventions.UpperCaseConstant
// phpcs:disable Generic.PHP.UpperCaseConstant
// phpcs:disable Squiz.WhiteSpace.OperatorSpacing

((Drupal) => {
  const { ElementBase, handleArrowKeyNav, wireDeeplink, writeDeeplinkHash } =
    Drupal.Vvj;

  class VvjaAccordionElement extends ElementBase {
    static get patternSlug() {
      return 'vvja';
    }

    // ---------------------------------------------------------------
    // Hydration — runs once when the element first becomes visible.
    // ---------------------------------------------------------------

    onHydrate() {
      /** @type {HTMLElement | null} */
      this._inner = this.querySelector(':scope > .vvja-inner');
      if (!this._inner) {
        return;
      }

      // Progressive enhancement: the server prints every pane readable (no
      // aria-hidden, no inert) and the CSS collapses closed panes only under
      // `.vvja-hydrated`. Write the hidden state first, then add the class in
      // the same task, so no frame shows a collapsed pane that is still
      // focusable.
      this._inner.querySelectorAll('.vvja-pane').forEach((pane) => {
        const isClosed =
          pane.parentElement?.classList.contains('closed') ?? false;
        pane.setAttribute('aria-hidden', isClosed ? 'true' : 'false');
      });
      this.classList.add('vvja-hydrated');

      /** @type {NodeListOf<HTMLElement>} */
      this._buttons = this._inner.querySelectorAll('.vvja-button');
      this._isExclusive = this._inner.dataset.exclusive === 'true';
      // Patterns only (class `vvj-pattern`): a Pattern whose CSS sets
      // `--vvja-motion: css` sizes the panels itself (side by side, a card
      // spanning a row), so no max-height is written. A view without a
      // Pattern never reads it.
      this._cssMotion =
        this.classList.contains('vvj-pattern') &&
        getComputedStyle(this).getPropertyValue('--vvja-motion').trim() ===
          'css';

      this._wireTriggerButtons();
      this._wireGlobalToggle();
      this._applyExpandDefault();
      this._initAriaLabels();
      this._neutralizeNestedLinks();
      this._initFocusableElements();
      this._wireResize();
      this._wireDeeplink();
    }

    // ---------------------------------------------------------------
    // Public API — delegated to via `Drupal.vvja.openPanel(...)` etc.
    // ---------------------------------------------------------------

    /**
     * @param {number} panelIndex 1-based.
     * @return {boolean}
     *   TRUE when the panel exists and is open, FALSE when it does not exist.
     */
    openPanel(panelIndex) {
      const button = this._getButton(panelIndex);
      if (!button) {
        return false;
      }
      const pane = button.nextElementSibling;
      if (!pane) {
        return false;
      }
      if (pane.getAttribute('aria-hidden') === 'false') {
        return true;
      }
      button.click();
      return true;
    }

    /**
     * @param {number} panelIndex 1-based.
     * @return {boolean}
     *   TRUE when the panel exists and is closed, FALSE when it does not exist.
     */
    closePanel(panelIndex) {
      const button = this._getButton(panelIndex);
      if (!button) {
        return false;
      }
      const pane = button.nextElementSibling;
      if (!pane) {
        return false;
      }
      if (pane.getAttribute('aria-hidden') === 'true') {
        return true;
      }
      button.click();
      return true;
    }

    /**
     * @param {number} panelIndex 1-based.
     * @return {boolean}
     *   TRUE when the panel's button was clicked, FALSE when it does not exist.
     */
    togglePanel(panelIndex) {
      const button = this._getButton(panelIndex);
      if (!button) {
        return false;
      }
      button.click();
      return true;
    }

    /**
     * @return {number[]} 1-based indices of currently-open panels.
     */
    getOpenPanels() {
      if (!this._inner) {
        return [];
      }
      const panes = this._inner.querySelectorAll('.vvja-pane');
      /** @type {number[]} */
      const open = [];
      panes.forEach((pane, index) => {
        if (pane.getAttribute('aria-hidden') === 'false') {
          open.push(index + 1);
        }
      });
      return open;
    }

    /**
     * @return {number}
     *   The number of panels, 0 before the buttons are wired.
     */
    getTotalPanels() {
      return this._buttons?.length ?? 0;
    }

    // ---------------------------------------------------------------
    // Per-button click + keyboard wiring.
    // ---------------------------------------------------------------

    _wireTriggerButtons() {
      if (!this._buttons) {
        return;
      }
      // Every header stays in the Tab order (WAI-ARIA accordion pattern).
      // A roving tabindex left no Tab stop when every panel was closed.
      // Arrow, Home and End still move between headers.
      this._buttons.forEach((button, index) => {
        button.addEventListener('click', this._handleAccordionClick, {
          signal: this.signal,
        });
        button.addEventListener(
          'keydown',
          (event) => {
            handleArrowKeyNav(event, this._buttons, index);
          },
          { signal: this.signal },
        );
      });
    }

    _wireGlobalToggle() {
      /** @type {HTMLButtonElement | null} */
      const globalToggleButton = this._inner?.querySelector(
        '.global-toggle .button.group-toggle',
      );
      if (!globalToggleButton) {
        return;
      }
      this._globalToggleButton = globalToggleButton;
      globalToggleButton.addEventListener(
        'click',
        () => {
          const isExpanded =
            globalToggleButton.getAttribute('aria-expanded') === 'true';
          this._handleGlobalToggle(isExpanded ? 'collapse' : 'expand');
          this._updateGlobalToggleState();
        },
        { signal: this.signal },
      );
    }

    _applyExpandDefault() {
      if (!this._inner || !this._buttons) {
        return;
      }
      const expandDefault = this._inner.dataset.expandDefault || 'none';
      if (expandDefault === 'first' && this._buttons.length > 0) {
        const firstPane = this._buttons[0].nextElementSibling;
        if (firstPane) {
          this._openPane(firstPane);
          this._activateButton(this._buttons[0]);
        }
      } else if (expandDefault === 'all') {
        this._handleGlobalToggle('expand');
        this._updateGlobalToggleState();
      }
    }

    // ---------------------------------------------------------------
    // Pane open/close mechanics.
    // ---------------------------------------------------------------

    /**
     * @param {Element} pane
     *   The accordion pane to open.
     */
    _openPane(pane) {
      if (!pane) {
        return;
      }
      /** @type {HTMLElement} */
      const p = /** @type {HTMLElement} */ (pane);
      if (this._cssMotion) {
        p.setAttribute('aria-hidden', 'false');
        this._toggleFocusableElements(p, false);
        return;
      }
      // Read before the write (JS-RULES.md rule 3).
      const height = p.scrollHeight;
      const wait = this.constructor._transitionMs(p);
      p.style.maxHeight = `${height}px`;
      p.setAttribute('aria-hidden', 'false');
      this._toggleFocusableElements(p, false);
      const settle = () => {
        if (p.getAttribute('aria-hidden') === 'false') {
          p.style.maxHeight = 'none';
        }
      };
      p.addEventListener('transitionend', settle, { once: true });
      // No transitionend comes when the height does not change (a pane open
      // on load) or max-height does not transition. The pane then kept the
      // height measured before its photo and fonts loaded and cut off its
      // last line (measured: 441px shown of 468px). The timer settles it.
      setTimeout(settle, wait + 50);
    }

    /**
     * The longest transition (duration plus delay) set on an element, in ms.
     *
     * @param {HTMLElement} el
     *   The element.
     *
     * @return {number}
     *   Milliseconds; 0 when nothing transitions.
     */
    static _transitionMs(el) {
      const style = getComputedStyle(el);
      const ms = (v) =>
        (v.trim().endsWith('ms') ? parseFloat(v) : parseFloat(v) * 1000) || 0;
      const delays = style.transitionDelay.split(',');
      return Math.max(
        0,
        ...style.transitionDuration
          .split(',')
          .map((d, i) => ms(d) + ms(delays[i] || '0s')),
      );
    }

    /**
     * @param {Element} pane
     *   The accordion pane to close.
     */
    _closePane(pane) {
      if (!pane) {
        return;
      }
      /** @type {HTMLElement} */
      const p = /** @type {HTMLElement} */ (pane);
      if (this._cssMotion) {
        p.setAttribute('aria-hidden', 'true');
        this._toggleFocusableElements(p, true);
        return;
      }
      // Read before the write (JS-RULES.md rule 3).
      const height = p.scrollHeight;
      p.style.maxHeight = `${height}px`;
      requestAnimationFrame(() => {
        p.style.maxHeight = '0';
      });
      p.setAttribute('aria-hidden', 'true');
      this._toggleFocusableElements(p, true);
    }

    /**
     * @param {HTMLElement} button
     *   The accordion header button to mark active.
     */
    _activateButton(button) {
      button.classList.add('active');
      button.removeAttribute('tabindex');
      button.setAttribute('aria-expanded', 'true');
      this._updateToggleIndicator(button, true);
      button.parentElement?.classList.remove('closed');
      button.parentElement?.classList.add('opened');
      // Shared state for Pattern scripts; returns at once without a Pattern.
      if (this._buttons) {
        const all = Array.from(this._buttons);
        this.writeState({
          index: all.indexOf(button),
          total: all.length,
          items: all.map((b) => /** @type {HTMLElement} */ (b.parentElement)),
        });
      }
    }

    /**
     * @param {HTMLElement} button
     *   The accordion header button to mark inactive.
     */
    _deactivateButton(button) {
      button.classList.remove('active');
      button.setAttribute('aria-expanded', 'false');
      this._updateToggleIndicator(button, false);
      button.parentElement?.classList.remove('opened');
      button.parentElement?.classList.add('closed');
    }

    /**
     * @param {HTMLElement} button
     *   The accordion header button that holds the plus and minus icons.
     * @param {boolean} isOpen
     *   TRUE when the pane is open, so the minus icon shows.
     */
    _updateToggleIndicator(button, isOpen) {
      const toggle = button.querySelector('.single-toggle');
      if (!toggle) {
        return;
      }
      this._toggleAriaHidden(toggle.querySelector('.b-plus'), isOpen);
      this._toggleAriaHidden(toggle.querySelector('.b-minus'), !isOpen);
    }

    /**
     * @param {Element|null} element
     *   The icon to show or hide; nothing happens when it is NULL.
     * @param {boolean} isHidden
     *   TRUE to hide the icon from view and from assistive technology.
     */
    _toggleAriaHidden(element, isHidden) {
      if (!element) {
        return;
      }
      element.setAttribute('aria-hidden', isHidden ? 'true' : 'false');
      element.classList.toggle('vvja-icon-hidden', isHidden);
    }

    /**
     * @param {HTMLElement} pane
     *   The accordion pane whose controls change.
     * @param {boolean} shouldDisable
     *   TRUE to make the pane inert as it closes, FALSE to restore it.
     */
    _toggleFocusableElements(pane, shouldDisable) {
      // `inert` takes a closed pane's controls out of the Tab order and the
      // accessibility tree, and leaves each control's own tabindex and
      // disabled state exactly as authored.
      if (shouldDisable && pane.contains(document.activeElement)) {
        // Focus inside a pane that closes would fall to the page body.
        const trigger = this.querySelector(
          `[aria-controls="${CSS.escape(pane.id)}"]`,
        );
        trigger?.focus({ preventScroll: true });
      }
      pane.inert = shouldDisable;
    }

    // ---------------------------------------------------------------
    // Click handlers.
    // ---------------------------------------------------------------

    _handleAccordionClick = (event) => {
      /** @type {HTMLElement} */
      const button = /** @type {HTMLElement} */ (event.currentTarget);
      const pane = button.nextElementSibling;
      if (!pane || !this._inner) {
        return;
      }
      const allButtons = this._inner.querySelectorAll('.vvja-button');

      /** @type {HTMLElement} */
      const p = /** @type {HTMLElement} */ (pane);
      const isOpen = this._cssMotion
        ? p.getAttribute('aria-hidden') === 'false'
        : !!p.style.maxHeight && p.style.maxHeight !== '0px';

      // No View Transition here: its whole-page snapshot fade flickers on
      // iOS (vvjb #3638891). The panes animate with their own CSS.
      const toggle = () => {
        if (this._isExclusive) {
          allButtons.forEach((other) => {
            if (other !== button) {
              const otherPane = other.nextElementSibling;
              if (otherPane) {
                this._closePane(otherPane);
              }
              this._deactivateButton(/** @type {HTMLElement} */ (other));
            }
          });
          if (isOpen) {
            this._closePane(p);
            this._deactivateButton(button);
          } else {
            this._openPane(p);
            this._activateButton(button);
          }
        } else {
          if (isOpen) {
            this._closePane(p);
            this._deactivateButton(button);
          } else {
            this._openPane(p);
            this._activateButton(button);
          }
          this._updateGlobalToggleState();
        }
      };
      toggle();

      this._updateDeepLinkHash(p);
    };

    /**
     * @param {'expand' | 'collapse'} action
     *   Whether to open every pane or close every pane.
     */
    _handleGlobalToggle(action) {
      if (!this._inner) {
        return;
      }
      const buttons = this._inner.querySelectorAll('.vvja-button');
      if (action === 'expand') {
        buttons.forEach((/** @type {HTMLElement} */ button) => {
          const pane = button.nextElementSibling;
          if (pane) {
            this._openPane(pane);
            this._activateButton(button);
          }
        });
      } else {
        const panes = this._inner.querySelectorAll('.vvja-pane');
        panes.forEach((pane) => this._closePane(pane));
        buttons.forEach((/** @type {HTMLElement} */ button) =>
          this._deactivateButton(button),
        );
      }
    }

    _updateGlobalToggleState() {
      const toggle = this._globalToggleButton;
      if (!toggle || !this._inner) {
        return;
      }
      const panes = Array.from(this._inner.querySelectorAll('.vvja-pane'));
      const allOpen =
        panes.length > 0 &&
        panes.every((p) => p.getAttribute('aria-hidden') === 'false');
      const allClosed =
        panes.length > 0 &&
        panes.every((p) => p.getAttribute('aria-hidden') === 'true');
      if (allOpen) {
        toggle.setAttribute('aria-expanded', 'true');
        this._toggleAriaHidden(toggle.querySelector('.b-plus'), true);
        this._toggleAriaHidden(toggle.querySelector('.b-minus'), false);
      } else if (allClosed) {
        toggle.setAttribute('aria-expanded', 'false');
        this._toggleAriaHidden(toggle.querySelector('.b-plus'), false);
        this._toggleAriaHidden(toggle.querySelector('.b-minus'), true);
      } else {
        toggle.setAttribute('aria-expanded', 'false');
        this._toggleAriaHidden(toggle.querySelector('.b-plus'), false);
        this._toggleAriaHidden(toggle.querySelector('.b-minus'), true);
      }
    }

    // ---------------------------------------------------------------
    // ARIA fallback labels + nested-link neutralization (v1 features).
    // ---------------------------------------------------------------

    _initAriaLabels() {
      this._buttons?.forEach((/** @type {HTMLElement} */ button) => {
        // The template builds the name from the trigger's visible text; an
        // image's alt is added after it, never in place of it, so the name
        // still starts with what a sighted user reads.
        const existing = (button.getAttribute('aria-label') ?? '').trim();
        const img = button.querySelector('img');
        const alt = img?.alt?.trim() ?? '';
        if (existing) {
          if (alt && !existing.includes(alt)) {
            button.setAttribute('aria-label', `${existing} ${alt}`);
          }
          return;
        }
        if (alt) {
          button.setAttribute('aria-label', alt);
          return;
        }
        const labelElement = button.querySelector('.button-label');
        button.setAttribute(
          'aria-label',
          labelElement?.textContent?.trim() || Drupal.t('Accordion Button'),
        );
      });
    }

    _neutralizeNestedLinks() {
      this._buttons?.forEach((button) => {
        const links = button.querySelectorAll('a');
        links.forEach((link) => {
          link.setAttribute(
            'data-original-href',
            link.getAttribute('href') ?? '',
          );
          link.removeAttribute('href');
          link.style.cursor = 'pointer';
          link.addEventListener(
            'click',
            (event) => {
              event.preventDefault();
              event.stopPropagation();
            },
            { signal: this.signal },
          );
        });
      });
    }

    _initFocusableElements() {
      if (!this._inner) {
        return;
      }
      const panes = this._inner.querySelectorAll('.vvja-pane');
      panes.forEach((pane) => {
        const isHidden = pane.getAttribute('aria-hidden') === 'true';
        this._toggleFocusableElements(
          /** @type {HTMLElement} */ (pane),
          isHidden,
        );
      });
    }

    // ---------------------------------------------------------------
    // Resize: recompute open-pane maxHeight on viewport-width change.
    // ---------------------------------------------------------------

    _wireResize() {
      if (this._cssMotion) {
        return;
      }
      let resizeTimeout;
      let lastResizeWidth = window.innerWidth;
      const onResize = () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(() => {
          if (
            window.innerWidth > 768 &&
            Math.abs(lastResizeWidth - window.innerWidth) > 30
          ) {
            if (!this._inner) {
              return;
            }
            const openPanes = this._inner.querySelectorAll(
              '.vvja-pane[aria-hidden="false"]',
            );
            // Read every height first, then write: a read after a write
            // forces a layout per pane (JS-RULES.md rule 3).
            const heights = Array.from(
              openPanes,
              (/** @type {HTMLElement} */ pane) => pane.scrollHeight,
            );
            openPanes.forEach((/** @type {HTMLElement} */ pane, i) => {
              pane.style.maxHeight = `${heights[i]}px`;
            });
            lastResizeWidth = window.innerWidth;
          }
        }, 100);
      };
      window.addEventListener('resize', onResize, { signal: this.signal });
    }

    // ---------------------------------------------------------------
    // Deep linking.
    // ---------------------------------------------------------------

    _wireDeeplink() {
      if (!this._inner) {
        return;
      }
      const enabled = this._inner.dataset.deeplinkEnabled === 'true';
      const id = this._inner.dataset.deeplinkId;
      if (!enabled || !id) {
        return;
      }
      wireDeeplink(this, 'accordion', id, this.signal, (panelIndex) => {
        // Defer one tick so post-hydration state has settled.
        setTimeout(() => this.openPanel(panelIndex), 100);
      });
    }

    /**
     * @param {HTMLElement} pane
     *   The pane whose open state is written to the URL hash.
     */
    _updateDeepLinkHash(pane) {
      if (!this._inner) {
        return;
      }
      const enabled = this._inner.dataset.deeplinkEnabled === 'true';
      const id = this._inner.dataset.deeplinkId;
      if (!enabled || !id) {
        return;
      }
      const panelIndex = pane.dataset.index;
      if (!panelIndex) {
        return;
      }
      if (pane.getAttribute('aria-hidden') === 'false') {
        writeDeeplinkHash('accordion', id, Number.parseInt(panelIndex, 10));
      }
    }

    // ---------------------------------------------------------------
    // Helpers.
    // ---------------------------------------------------------------

    /**
     * @param {number} panelIndex 1-based.
     * @return {HTMLElement | null}
     *   The panel's trigger button, or null when the index is out of range.
     */
    _getButton(panelIndex) {
      if (
        !this._buttons ||
        panelIndex < 1 ||
        panelIndex > this._buttons.length
      ) {
        return null;
      }
      return this._buttons[panelIndex - 1];
    }
  }

  if (!customElements.get('vvja-accordion')) {
    customElements.define('vvja-accordion', VvjaAccordionElement);
  }
})(Drupal);
