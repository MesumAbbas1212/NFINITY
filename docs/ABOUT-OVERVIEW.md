# About page — independent brand-overview reader

Location: `/about`, section `#mission`, below the main page banner.

## Layout

The left column and right mountain-image block share `--brand-story-height: 480px`. The left column is a vertical flex container:

1. The eyebrow and “Real people. Real needs. Meaningful solutions.” heading remain outside the scrolling element and do not shrink.
2. The body fills the remaining column height with `flex: 1`, `min-height: 0`, `overflow-y: auto`, and a 1rem right inset.
3. The overall column—not the body plus an extra 480px—matches the image height, keeping their bottom edges aligned.

The existing two-column layout is retained on desktop/tablet. The existing responsive stacking is retained on small screens, with a bounded reading pane.

## Content source

`src/content/brand-overview.js` contains the exact text pasted in the request, rendered as headings, paragraphs, and a semantic five-item list by `src/components/BrandOverview.jsx`.

The attached PDF is retained at `resources/content/NFYNYTY_VAULT_Brand_Overview_Revised.pdf`. It includes additional closing material and different phrasing in a few places. The explicitly pasted “Text Content to insert” was treated as authoritative; attachment-only material was not silently appended.

## Scrolling and accessibility

- Thin `#d4af37` scrollbar thumb with a muted gray/navy track.
- `overscroll-behavior-y: contain` prevents wheel/touch scroll chaining into the page.
- Stable scrollbar gutter avoids width changes.
- Named `role="region"`, `tabIndex={0}`, keyboard guidance, and a focus-visible outline.
- Native smooth scrolling only when motion is allowed; reduced-motion users get immediate scrolling.
- `data-quiet-skip` keeps the long-form text visible without staggered reveal effects while reading.
- `data-quiet-scroll` allows the outgoing route snapshot to preserve its inner scroll position.
- Print styles remove height/overflow limits so the entire overview is printed.

## Files and test

- `src/pages/About.jsx`
- `src/components/BrandOverview.jsx`
- `src/content/brand-overview.js`
- `src/theme/reference.css`
- `src/motion/QuietRoutes.jsx`
- `scripts/about-scroll-test.js`

Run `npm run test:about` with the local preview server running. The test verifies complete content, independent scrolling, fixed headings, equal heights, keyboard behavior, responsive layouts, motion snapshots, and printing.
