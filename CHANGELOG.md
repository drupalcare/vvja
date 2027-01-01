# Changelog

All notable changes to the VVJA module are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project follows [Semantic
Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.1.2] — 2027-01-01

### Changed

- VVJ Core 2.1.1 or newer is required. Composer updates it together with this module.

### Fixed

- **Row class** works: the class is printed on each accordion item. Tokens in it, and keeping it when the format settings are saved, need a VVJ Core release newer than 2.1.0. A site with its own copy of `views-view-vvja.html.twig` must add the row attributes to that copy, as in the module's template.
- Deep linking: two accordions with names that start alike, such as `team` and `team-2`, no longer react to each other's address. This needs a VVJ Core release newer than 2.1.0.
- Keyboard: a key pressed with Alt, Ctrl or Command is left to the browser. This needs a VVJ Core release newer than 2.1.0.
- Drupal 12 can validate the settings of a view again: the fixed lists of values in the configuration schema use the `choices` form.

## [2.1.1] — 2026-12-31

### Fixed

- Pattern Agenda: the line beside each item draws itself as the page scrolls. Boxes around it cut the effect off from the page scroll. Browsers without scroll-driven animations and visitors who prefer reduced motion see no movement, as before.

## [2.1.0] — 2026-11-27

First release from the new `2.1.x` branch. Covers everything since 2.0.1, the last published release.

### Changed

- iPhone: opening or closing a pane no longer flickers (the whole-page View Transition is gone; the panes animate with their own CSS), and a button with a short title fills the full row.
- Accessibility: without JavaScript every pane is shown and readable (the collapse now applies only after the script runs); a closed pane is `inert` instead of having every control's tabindex and disabled state rewritten; focus inside a pane that closes moves to its button; an image's alt is added after the trigger's text in the button name instead of replacing it; the fallback name is translated; panes are named regions when there are six or fewer; the unused "Close or Open tab" text is gone; the Spotlight Pattern keeps a focus ring when its round toggle is off.
- Accessibility: in Windows high contrast (forced colors) the Pattern icons stay visible; they are masks painted with the text color, which the system used to replace.
- Patterns: the bridge reads the shared `--vvj-theme-*` roles; the stage buttons keep the stage tokens.
- Patterns: every hard-coded color is now a vvja token, and Solo and APEX get a theme bridge (`pattern-bridge-solo`, `pattern-bridge-apex`) that maps the vvja controls to the theme colors; the black-and-white look is unchanged.
- Text follows the drupal.org standards: the module description begins with a verb, "JavaScript" is spelled as the language spells it, settings titles are in sentence case, and the README has its project and issue queue links.
- Code style: JavaScript and CSS follow Drupal core's ESLint, Stylelint and Prettier rules, and the spell-check job passes with a project word file. Rendering and behavior are unchanged.
- Pattern Agenda: the expand/collapse-all button is a 44px square with its icon centered again; a theme `.button` rule (Olivero) padded it 27px on each side.
- Layout: Pattern layout now follows the width the Pattern itself gets (container queries on `vvj-region`) instead of the screen width, so Patterns lay out correctly in a narrow content column; overlays and the Pattern root keep screen-width queries.
- Layout: Pattern Stage now also follows its own width: the steps and the controls take the left column of the Pattern's own box, so the photo stage no longer depends on the screen width.
- Pattern Cards: the cards sit in a fixed-column grid and keep their size when one opens, so the page no longer jumps; the open card scrolls into view (instantly when reduced motion is set). Pattern Spotlight: the round toggle keeps its 44px size beside a long title, and the title is clipped visually only (its full text stays in the accessible name).

### Fixed

- Patterns: Spotlight's arrows lead its bar on a wide region, so they no longer sit where another Pattern's do.
- Patterns: Spotlight and Cards arrows point the reading way on right-to-left pages; the open Spotlight pill keeps its padding on the start side; the Stage summary stays clear of the step's progress line.
- Patterns: spacing, corner radius, type size, shadow and motion read shared `--vvj-*` variables with fallbacks, so a site or theme can adjust them in one place; a few odd values moved to the nearest step, under 10%.
- Patterns: each Pattern states its stage, ground, placement and the kinds of site it serves best in `pattern.yml`.
- Patterns: sizes that followed the screen width (`vw`) now follow the Pattern's own width (`cqi`), so a Pattern in a sidebar or narrow column keeps its proportions.
- An open panel no longer keeps the height measured before its photo and fonts loaded: when no transition ends (a panel open on load), a timer releases the height, so the last line is not cut off.
- Help page: follows the drupal.org help text standard (translatable About and Uses sections) instead of printing README.md as raw text.
- Pattern Cards: an opened card stays on the row it was clicked in and spans it; the other cards flow around it. It no longer jumps to the top of the grid, and previous and next keep the open card on the same row.
- Accessibility: the header button name is the row text as written; it is no longer passed through `t()`, so site content no longer fills the interface translation table.
- Accessibility: every accordion header is a `<button>` (deep-link mode rendered a link that Space did not open) and stays in the Tab order; header names read with spaces between fields; items no longer carry an unnamed `role="region"`; the Agenda dock chip name starts with its visible text.
- Pane open and close read the pane height before writing max-height (JS-RULES.md rule 3); behavior unchanged.
- The accordion reads every panel height before it writes any, so opening a panel no longer forces extra layout passes.

### Added

- **Patterns**: 5 ready-made designs for this format (Spotlight, Stage, Answers, Cards, Agenda). Pick one in the "Patterns" section of the format settings and its layout, animation, styling and deep linking settings are applied to the view. Needs the `vvj_patterns` module from `vvj_core`; the optional `vvj_patterns_demo` module adds example views.
- **APEX design-token consumption**: every CSS color / dimension / typography
  reads `var(--apex-token, fallback)` with system-color-keyword fallbacks
  (`Canvas`, `CanvasText`, `Highlight`). Looks beautiful in APEX themes;
  respectable in any other theme; Forced-Colors-mode compatible.
- **Cascade-layer self-declaration**: every component CSS file declares `@layer
  apex.foundation, apex.tokens, apex.layout, apex.components, apex.utilities;`
  at the top so layer order is predictable on non-APEX sites (idempotent on APEX
  sites).
- **All four mandatory media queries**: `prefers-reduced-motion`, `prefers-
  contrast: high`, `forced-colors: active`, `print`, present in every CSS file.
- **AbortController-tracked listeners** in JS: `detach('unload')` aborts every
  event listener for every accordion in the unload context, preventing memory
  leaks across AJAX page swaps.
- **Drupal 11.3+ + PHP 8.3+ requirement**: typed class constants, readonly
  properties, first-class callable syntax, `string`/`int`/`array` constant
  types.

### Removed

- `src/SvgSanitizer.php`: moved to `drupal/vvj_core` as
  `vvj_core.svg_sanitizer` service. Code lifted verbatim; no behavior change.
- `src/Twig/VvjaTwigExtension.php`: `safe_html` filter moved to
  `drupal/vvj_core` as `vvj_core.twig_extension`. Same filter name, same
  behavior.

### Security

- **Defense-in-depth SVG sanitization**: admin-form validation + render-time
  re-sanitization unchanged from v1, but `SvgSanitizer` PHPDoc + array shapes
  tightened. Same allowlist parser, same threat model.

## [2.0.0 to 2.0.1] (last release 2026-10-05)


**Drop-in upgrade for 1.x sites.** v2 modernizes internals: OOP hooks,
AbortController-tracked listeners, PHP 8.3 typed constants, **`vvj_core`
foundation extraction**, while preserving every CSS rule, every plugin ID,
every theme hook, every Twig template name, and every JS feature from 1.x.
Stored option values are converted to the v2 shape by update 10002. Run
`composer update drupal/vvja`, `drush updb` and `drush cache:rebuild`.

### Fixed


- Update 10002 converts v1 views to the v2 option shape. The 1.x option
  `first_toggle` (first panel open) becomes `expand_default: first`; before this,
  upgraded accordions silently stopped opening their first panel.

### Added

- **`drupal/vvj_core` dependency.** Composer pulls it automatically. Provides
  the `VvjStylePluginBase` abstract class, shared services
  (`vvj_core.svg_sanitizer`, `vvj_core.token_resolver`,
  `vvj_core.unique_id_generator`, `vvj_core.breakpoint_registry`), shared
  `safe_html` Twig filter, cascade-layer CSS contract, and AAA-level focus
  indicators. Pattern modules consume the foundation instead of duplicating it
  10×.
- **Plugin LOC reduced from 759 → 411 (45% reduction).** Most of the boilerplate
  (form weights, warning, advanced/deeplinking/token-doc sections, library list,
  render(), validate(), unique-id generation, deeplink slug normalization) moved
  to `VvjStylePluginBase`. Only pattern-specific concerns (Behavior, Animation,
  Layout, Custom Icons sections + the 12 vvja-only options) live in the
  `Accordion` plugin.
- **Token resolution delegates to shared `vvj_core.token_resolver`.**
  `[vvja:field]` and `[vvja:field:plain]` semantics preserved; the same code now
  serves every VVJ pattern instead of being duplicated.
- **SVG sanitization delegates to shared `vvj_core.svg_sanitizer`.** Same
  allowlist parser, same threat model; one copy across the suite.
- **OOP hooks** under `src/Hook/` using the `#[Hook]` attribute pattern —
  replaces all procedural hooks in `vvja.module`. Constructor-injected via DI;
  no more `\Drupal::service()` calls.
- **Arrow-key navigation** between accordion triggers (Up / Down / Home / End)
  per W3C ARIA Authoring Practices Guide accordion pattern.
- **PHPStan-strict array shapes** (`list<T>`, `array<K, V>`, `array{key: type}`)
  on every method signature; zero `iterableValue` violations.
- **CustomEvent dispatching** on `document` with `vvja:` prefix (`vvja:ready`)
  for cross-behavior coordination, replaces global registry patterns.

### Changed

- **`vvja.module` is now a stub.** Hooks live in `src/Hook/*.php` classes with
  `#[Hook('hook_name')]` attributes. Procedural `function vvja_*()` hooks are
  removed. *No backwards-compat impact*. Module-handler discovery resolves the
  new pattern transparently.
- **Internal class renames.** PHP classes adopt PSR-12 conventions:
  `ViewsVanillaJavascriptAccordion` → `Accordion`; `VVJATwigExtension` →
  `VvjaTwigExtension`. **Plugin ID (`views_vvja`) and service ID
  (`vvja.twig_extension`) are unchanged.** Anyone who subclassed the v1 PHP
  classes (rare) needs to update the parent class name.
- **CSS files preserved verbatim from v1.** Same paths (`css/vvja.css`,
  `css/vvja-style.css`, `css/vvja-admin.css`), same library contract
  (`vvja/vvja` always attached, `vvja/vvja-style` opt-in via the "Enable CSS
  Library" checkbox), same rules byte-for-byte. The earlier v2 attempt to split
  structural-vs-visual into a Single Directory Component was reverted after
  surfacing prop-validation errors in the Views UI on every form change: v1
  used a plain Twig template, v2 does the same.
- **JavaScript modernization.** Same behavior, ES2022 idioms, `let`/`const`,
  arrow functions, optional chaining, `???` nullish coalescing. AbortController
  + once() + native button keyboard handling.
- **Transliteration injected via DI** instead of `\Drupal::transliteration()`.

### Removed

- Cross-cutting constants (TOKEN_PATTERN, DEEPLINK_*, transition-speed bounds,
  unique-ID range), moved to `Drupal\vvj_core\Constants\ValidationBounds`.
  Pattern-specific accordion constants stay in `Drupal\vvja\VvjaConstants`.
- Procedural hooks in `vvja.module` (moved to OOP `#[Hook]` classes).



### Drupal core / PHP

- Now requires Drupal `^11.3 || ^12` (was `^10 || ^11`)
- Now requires PHP `>=8.3` (was unspecified)

### Migration guide (from 1.x)

For most sites: `composer update drupal/vvja` and `drush cache:rebuild` is
sufficient. Specifically:

| What you had | What stays the same in 2.0 |
|---|---|
| Existing views using "Views Vanilla JavaSc… | Continue working |
| Theme overrides of `views-view-vvja.html.twig` | Continue working |
| Custom SVG icons in any view | Re-validated on next save; no manual actio… |
| Deep-link slugs in any view | Continue working: same URL fragment shape |
| `[vvja:field]` token usage in Views text a… | Continue working: token system 

| What changed | Action you might take |
|---|---|
| You subclassed `Drupal\vvja\Plugin\views\s… | Update parent class name to `Dru
| You consumed `Drupal\vvja\SvgSanitizer` di… | Use `\Drupal::service` ` / `vali
| You attached `vvja/vvja-style` library directly (rare) | Continues to work |
| You override the visual via plain CSS in y… | Visual will look slightly differ

### Acknowledgments

v2 architecture target locked in [docs/planning/CONTRIB-
MODERNIZATION-V2.md](https://github.com/flashwebcenter/apex/blob/main/docs/planning/CONTRIB-
MODERNIZATION-V2.md) of the APEX project.

---

## [1.0.0 and earlier]

See git history. v1 architecture used procedural hooks, hardcoded colors,
separate `vvja-style` library, and was Drupal 10 / 11 compatible.
