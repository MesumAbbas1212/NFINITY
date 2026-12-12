# Release verification — version 2.4 / download v9

Verified **October 17, 2026** against the production-built demo application. Live database schema: **3**.

## Product cleanup, cart, and preserved-artwork HD update

**PASS — requested presentation, real cart flow, and asset delivery.**

- Product-detail edition selector, visible edition labels, and the USD/PKR price block are removed. Backend products/prices remain intact.
- The primary action is Add to cart. Cart selections persist through refresh, reject duplicate copies, can be removed, and expose server-quoted prices only in the cart/checkout.
- Guest cart → registration → authenticated checkout → protected PDF download → cleared cart was exercised in a browser.
- Multi-item browser checkout creates the appropriate orders and opens downloads in the personal vault.
- Server tests cover authoritative USD/PKR totals, tampered-price rejection by calculation, invalid/duplicate item validation, atomic failure, idempotent replay, changed-request rejection, and cross-user reference rejection.
- The product brand label measures 13px / weight 700. Product-information h3/h4 headings measure 13px / weight 700 / rgb(181,126,49), matching #b57e31.
- Four artwork masters have 3840px long edges (wide scenes are 3840px wide). Responsive smaller derivatives are served via srcset.
- Logo update (December 12, 2026): the header and footer use the transparent 2000×2000 master. The 512×512 favicon contains the infinity mark alone.
- Artwork is preserved, upscaled, and sharpened. This is not a claim that missing source detail was recovered or that the artwork is natively 4K.
- Home, About, product/gallery, cart, and responsive image-source usage were checked. No horizontal overflow was found in the tested desktop/mobile views.
- The reference-layout, gallery, product-information, motion, API (91 assertions), and account/commerce browser suites passed after the cart-flow update.

Commands: `npm run test:cart`, `npm run test:assets`, and the existing regression scripts. Database schema remains 3; cart selection is browser-local and completed orders persist in SQLite. Payment remains simulated.

## Complete product-information update

**PASS — full supplied PDF content on the right-hand side.**

- The complete three-page document was independently extracted and compared with `shared/product-information.js`, normalizing only whitespace and PDF bullet glyphs.
- All six sections, three barrier groups, 18 sub-problem bullets, eight audience entries, 13 included elements, and six core-principle points are rendered.
- The original short description and feature checklist are absent from the right-hand product-details column.
- The supplied subtitle replaces the former tagline; the title retains the existing site typography.
- Standard and Premium display the complete common product overview. Existing prices, variant links, gallery media, and checkout controls remain intact.
- The long information has independent, keyboard-accessible scrolling. Page, title, price, and gallery positions remain fixed during inner scrolling.
- Desktop columns remain equal-width/equal-height; five viewport sizes pass without horizontal overflow.
- Route snapshots retain the reader's scroll position; print output is not clipped.
- A separate checkout note clarifies that the demo provides sample files rather than the complete final system described.

Commands: `python scripts/check-product-information.py` and `npm run test:product-info`. The gallery and full account/commerce browser suites also passed. No database schema, price, order, or downloadable-product-file change was made.

## Product gallery release

**PASS — standard e-commerce gallery, equal columns, real video, and preserved purchase controls.**

- Exactly one product-details block remains on the right and one gallery on the left.
- Desktop columns are equal in width and height at 1440, 1024, and 853px; their top and bottom edges match within browser rounding.
- Both editions provide exactly five thumbnails: four images and a 16-second silent sample MP4.
- All image assets load; switching previews does not change the media-frame height.
- Click, deliberate mouse hover, arrow-key navigation, selected states, previous/next, and image enlargement work.
- Actual video playback, duration, native seeking, and byte-range streaming were verified. The preview does not autoplay.
- Playback stops when switching items or editions, opening authentication or checkout, and leaving the video.
- The existing “Take a look inside” modal and edition controls still work.
- Responsive layouts were checked for both editions at five widths, including 390px and 320px. Real touch taps and mobile video playback passed.
- A simulated missing image produces a recoverable error state without breaking the product page.
- The gallery uses the requested `#081627` navy and `#F5B862` gold accents. Existing product text, prices, account data, product files, and checkout logic are unchanged.
- Media is explicitly labelled as preview material derived from the existing sample PDFs; no final-product pages or external video service are invented.

Command: `npm run test:gallery`. The full 91-assertion API suite, account/commerce browser journeys, motion, About-scroll, and revised-FAQ suites were rerun successfully. The attached professional product-information PDF is retained as reference; this request changes layout/media, not the existing product copy.

## About overview patch

**PASS — targeted scroll, content, layout, and accessibility checks.**

- Full pasted overview is rendered, including all four internal section headings and both Vault descriptions.
- Desktop text and image boxes both measure 480px, with matching top and bottom edges.
- Only the body scrolls; heading positions and image position remain unchanged.
- Mouse-wheel scrolling stays in the reading pane, including at its lower boundary; the document scroll position is unchanged.
- Focusable, named region supports keyboard Page Down, with a visible focus indicator.
- Scrollbar thumb is `#d4af37`, with a thin gray track.
- Layouts at 1440, 853, 390, and 320px retain readable text and avoid horizontal overflow; mobile stacking is preserved.
- Reader paragraphs are excluded from decorative scroll reveals, so no text is hidden while reading.
- Outgoing page-transition snapshots preserve the inner scroll position.
- Reduced-motion behavior and complete, unclipped printing pass.

Command: `npm run test:about`. Motion and revised-FAQ suites were rerun for this patch. This is a frontend/content update; database schema and stored account/order data are unchanged. The broader verification recorded below remains the established baseline for the unchanged application features.

## Revised FAQ — supplied PDF

**PASS — all 41 questions and answers, 8 topics, and source numbering.**

- The original revised PDF is retained in `resources/content/`; its checksum and independently extracted text were checked against `shared/faq-content.js`.
- Every rendered question and answer was compared with the source, and all 41 accordion controls were opened and checked.
- Topic counts (6, 5, 7, 4, 5, 5, 4, 5), question/answer search, no-results behavior, and reset controls passed.
- Keyboard Enter/Space controls, accessible answer-panel relationships, and direct question links passed.
- Site-wide search returns FAQ results and opens the matching answer.
- Products and both editions use revised answers from the same source; stale FAQ copy was removed.
- FAQPage structured data contains the same 41 question/answer pairs.
- The page was checked at 1440, 853, 390, and 320px; no horizontal overflow was found. Printing exposes the answers.
- The current navy/gold design and FAQ navigation position are retained.
- The document’s editorial “Before Publishing” note is in the owner checklist, not a public question. Preview payment/sample-file limits are presented separately from the unchanged authored answers.

Commands: `python scripts/import-faq.py --check` and `npm run test:faq`. The API, account/commerce browser, reference-design, motion, and migration suites were also rerun successfully. No new database migration or product-file change was needed for this content update.

## Reference design and whole-site theme

**PASS.** The homepage was visually reviewed against the supplied 853×1280 reference. Its header, hero, purpose pillars, product feature, Reflection invitation, and footer use the same band positions/heights, allowing less than two pixels of browser rounding. The logo, mountain scenes, and book cover are derived from the supplied artwork; copy and controls are functional HTML.

Sampled navy, ivory, and gold values are recorded in `src/theme/palette.json`. Tests verify the principal computed colors. FAQ appears immediately after Contact in desktop, mobile, and footer navigation.

The theme is applied beyond the homepage: Products, both editions, About, Reflection, Contact, FAQ, Knowledge Hub, Quotes Library, newsletter, legal pages, member vault, account settings, product/checkout dialogs, and all administrator views including the new inbox.

**68 page/viewport combinations passed** at 1440, 853, 390, and 320 pixels. Mobile overflow found in the vault tabs, library filters, and footer divider was corrected. The vault's sidebar note contrast was corrected after screenshot review.

Command: `npm run test:reference`.

## Contact, Reflection, FAQ, and studio inbox

**PASS — real browser and API checks.**

- Contact and Reflection submissions receive real receipt references and are saved to SQLite.
- Optional anonymous reflections are supported.
- Invalid submissions are rejected; unauthenticated inbox access is rejected.
- Administrator inbox read, review/archive status changes, and confirmed deletion work.
- FAQ search and category filters work.
- Product names are read from the updated catalog; old product URLs redirect.
- No automatic email sending is claimed or performed.

## Existing full-stack functions

**PASS — 91 HTTP assertions.**

Authentication/authorization, validation, request checks, private data paths, search and topic filters, bookmarks, reading completion, server-calculated prices, checkout idempotency, USD/PKR demo orders, ownership-protected PDF downloads, order history/reversals, article and quote CRUD, newsletter consent/export/unsubscribe, authenticator enrollment/login/disable, password changes, metadata, sitemap, 404s, activity logs, and removed-route checks all passed.

Command: `npm test`.

## Account and commerce browser journeys

**PASS — no JavaScript runtime errors.**

Signup from a pending bookmark, reading completion/history, quote copying/saving, keyboard search, planner page preview, PKR demo checkout, a real PDF download, personal purchase history, administrator draft/publish/view/delete, order reversal, subscriber CSV export, Member/Admin-only sign-in, retired-page checks, and mobile navigation were exercised.

The original suite's **24 responsive views** also passed after updating its routes for the new design.

Command: `npm run test:browser`.

## Cinematic motion

**PASS.**

- 1.4-second text entrances, the progressive easing curve, and 150ms stagger groups.
- 1.8-second hero/featured scene entrances with 1.03-to-1 scale and soft blur; lower filter cost on mobile.
- Fixed layout dimensions during reveals; no entrance replay when scrolling back.
- Gold CTA fill and exact 5px arrow movement.
- 600ms route cross-fades; inert outgoing snapshots with no duplicate IDs, accessible headings, or outgoing API calls.
- Immediate query filters, interrupted navigation cleanup, and browser Back.
- Keyboard-focused content becomes visible immediately; dialogs stay outside transformed page containers.
- Reduced-motion first visits and live preference changes, missing-observer fallback, mobile navigation, and printing.
- Source checks ensure active motion is preference-gated and uses only opacity, transform, or filter.

Command: `npm run test:motion`.

## Database upgrades and data preservation

**PASS.**

- Existing account rows were fingerprinted before the upgrade and checked afterward.
- Existing orders, product IDs, prices, active flags, and download filenames were preserved.
- Schema 3 contains 12 application tables, including the private studio inbox.
- Synthetic migration tests cover the older Member/Admin cleanup, preserved passwords/TOTP/saved resources, session boundaries, foreign-key rollback, ID high-water marks, and repeat-run safety.
- Branding migration tests preserve custom prices, order ownership, visibility, and unrelated custom PDFs, while updating shipped sample PDFs.
- SQLite integrity checks pass; foreign-key checks return no violations.

Command: `npm run test:migration`.

## Build and limits

Production Vite build passes. Fonts and reference artwork are local. Standard/Premium downloads remain three/six reusable A4 pages. Test fixtures are uniquely prefixed and cleaned up without resetting user data. The dependency audit reports no known vulnerabilities at verification time; this is not an independent security audit.

Live merchant processing/refunds, email delivery, production hosting/TLS/WAF, scheduled off-host backups, business/legal review, and an actual Docker deployment remain owner-side launch requirements. See `README.md`.
