# Cinematic Reveal — Navy & Gold

**Purpose Beyond Categories. Ideas Into Solutions.**

An intentionally restrained, cinematic animation layer for the reference-themed NFYNYTY VAULT. It follows the supplied animation brief while keeping the existing website, database, member accounts, and store functional. No GSAP, Framer Motion, or other runtime animation library is required.

## Timing and behavior

| Interaction                      | Implementation                                                                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Text, headings, editorial blocks | Opacity 0 → 1; translateY(15px) → 0; **1.4 seconds**; `cubic-bezier(0.25, 1, 0.5, 1)`                                                                              |
| Sibling sequencing               | **150ms** steps; maximum delay 600ms. Later scroll batches restart their sequence so newly reached paragraphs do not wait on old siblings                          |
| Photography and planner artwork  | Opacity 0 → 1; scale(1.03) → 1; blur(2px) → 0; **1.1 seconds** (hero and featured scenes use **1.8 seconds**); `cubic-bezier(0.33, 1, 0.68, 1)`                    |
| Small-screen image blur          | 1px rather than 2px, reducing filter work on mobile                                                                                                                |
| Category/article hover           | A low-opacity subtle warm-gold overlay fades in over **0.4 seconds**; the inline arrow translates **exactly 5px** horizontally. No card lift or heavy hover shadow |
| Primary/secondary CTA hover      | A pseudo-element's opacity supplies the background fill over **0.5 seconds**, `ease-in-out`; the button itself does not jump                                       |
| Router path change               | Outgoing opacity 1 → 0; incoming opacity 0 → 1 and translateY(10px) → 0; both **0.6 seconds**                                                                      |
| Filter/query change              | No page transition or remount. Filters and workspace tabs remain responsive                                                                                        |
| Dialogs and feedback             | Restrained opacity/translate entrances. No delayed scroll reveal for forms, errors, confirmations, or administrative controls                                      |

All keyframes and transitions animate only `opacity`, `transform`, or `filter`. Width, height, margins, padding, positional offsets, borders, backgrounds, and shadows are not interpolated. Tint changes use a fixed-color pseudo-element and animate its opacity.

## Files

```text
src/motion/preferences.js       Shared, reactive OS/browser motion preference
src/motion/useQuietReveal.js    IntersectionObserver enhancement and lifecycle cleanup
src/motion/QuietRoutes.jsx      Route cross-fades and outgoing snapshot management
src/motion/quiet-reveal.css     Motion tokens, keyframes, interaction styles, fallbacks
scripts/motion-test.js          Source-level motion audit and real-browser checks
```

`src/main.jsx` imports the base styles, motion styles, and then the reference theme. The theme supplies the navy transition backdrop, gold interaction colors, and slower photographic-band entrances. `src/App.jsx` renders the existing routes through `QuietRoutes` and coordinates page-title/scroll updates with the displayed route.

## Reveal architecture

- One IntersectionObserver is attached to the live editorial page.
- Elements remain visible by default. Hidden starting states are applied only when motion is allowed and IntersectionObserver is available.
- The observer triggers once, near the viewport edge, then unobserves the element. Returning to an already-read section does not replay it.
- A MutationObserver discovers content loaded from the API, with scanning batched into a single animation frame.
- The outermost text/card block animates as a unit, avoiding unnecessary nested text movement. Images can have their own soft-focus effect.
- Images wait for load/error before revealing, so a late asset does not abruptly appear halfway through its own fade.
- `will-change` is applied only while the reveal is running and then removed.
- Every observer, event listener, timer, and pending animation frame is cleaned up when the page is removed or reduced motion is enabled.

The suite uses block reveals, not per-letter or per-word DOM splitting. Text stays semantically intact for assistive technology, copying, search, and responsive line wrapping.

## Page transition architecture

`QuietRoutes` preserves the current route long enough to make a short-lived DOM snapshot of its visual state, then mounts the destination normally. The old React page is **not** mounted a second time and does not repeat its API requests or effects.

The snapshot is:

- Frozen at its current visual position, including navigation from a scrolled page.
- Inert, hidden from assistive technology, and excluded from pointer interaction.
- Stripped of duplicate IDs, autofocus attributes, executable/embed elements, and password values.
- Removed after the 600ms fade, with a bounded timer fallback.

Only one live route and, temporarily, one snapshot exist. A subsequent navigation replaces the old snapshot instead of queuing animations. Resizing, backgrounding the tab, and reduced-motion changes settle the transition promptly.

Outgoing positioning is measured once per navigation; those offsets are set statically, not animated. No continuous JavaScript layout-measurement loop is used.

## Accessibility and functional behavior

Every active animation/transition is contained in a `prefers-reduced-motion: no-preference` CSS query. The JavaScript preference subscription also prevents hidden reveal states and route snapshots when reduced motion is requested.

When reduced motion is enabled:

- Content is fully visible, with no animated transforms or blur.
- Page changes and scripted scrolling are immediate.
- Existing animations and snapshots are cancelled, including a preference change during a transition.
- Decorative static book angles remain intact; an instantaneous reading-progress value remains informative.

Keyboard focus reveals its target block immediately. Snapshot copies cannot receive focus. Programmatic focus is restored only when the clicked page content disappears and the user has not already focused another control.

Dialogs are portaled to `document.body` so a temporarily transformed page never changes their fixed viewport positioning. The article reading indicator also lives outside the page layer and uses `scaleX` instead of animating its width.

Print styles reveal all content, including sections never scrolled into view. Without IntersectionObserver, the page simply stays visible. This suite does not introduce new database records, tracking cookies, or third-party requests.

## Tuning and extending

Shared tokens:

```css
:root {
  --transition-slow: 1.4s cubic-bezier(0.25, 1, 0.5, 1);
  --transition-medium: 1.1s cubic-bezier(0.33, 1, 0.68, 1);
  --transition-interactive: 0.4s ease-in-out;
  --quiet-page-duration: 0.6s;
  --quiet-image-blur: 2px;
}
```

The observer recognizes existing headings, paragraphs, editorial cards, images, and planner artwork. New components can opt in without adding layout wrappers:

```jsx
<section data-quiet-block>Thoughtful editorial content.</section>
<img data-quiet-image src="/images/one-thing.jpg" alt="A quiet planning practice" />
<div data-quiet-skip>Essential interactive feedback that should stay immediate.</div>
```

For a new route, reuse the existing `QuietRoutes` render structure. The Member/Admin workspaces intentionally skip scroll reveals; they receive only the page transition. Never add bounce/elastic easing, perpetual decorative motion, animated layout dimensions, or a hidden-state rule outside the preference guard.

## Verification

With the local demo server running:

```bash
npx playwright install --with-deps chromium
npm run test:motion
```

The suite checks the timing/easing values, 150ms staggering, soft-focus start/end states, stable layout dimensions, reveal-once behavior, 5px arrows, tint/fill durations, route snapshot safety, interrupted navigation, browser Back, immediate filtering, keyboard access, portal dialogs, reduced-motion changes and first visits, missing-observer fallback, printing, and 320px/390px layouts. The ordinary API, database migration, and account/commerce browser suites remain available separately.
