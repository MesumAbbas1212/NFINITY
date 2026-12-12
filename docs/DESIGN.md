# Reference design implementation

Reference: `resources/design-reference.jpeg` (853 × 1280).

The homepage is reconstructed from the supplied composition using real HTML copy and functional controls. Its mountain scene, planner cover, and right-hand Reflection illustration come from that reference. Screenshot text on the left of the photographic bands is replaced by live text; the low-detail backdrop behind it is reconstructed. The original right-hand photography and cover artwork remain intact.

## Desktop composition

At an 853px viewport, the principal bands are aligned as follows (measured browser geometry allows subpixel rounding):

| Band                  |  Top | Height |
| --------------------- | ---: | -----: |
| Header                |    0 |     63 |
| Hero                  |   63 |    386 |
| Purpose/value pillars |  449 |    242 |
| Featured planner      |  691 |    306 |
| Reflection invitation |  997 |    180 |
| Footer                | 1177 |    103 |

A fluid reference unit scales the desktop composition. At 780px and below, the layout adapts to a readable mobile presentation rather than shrinking all six navigation links and four-column content into tiny text.

## Colors

The palette is recorded in `src/theme/palette.json` with sampling information. Principal values:

- Navy: `#031c30`; deeper photographic/navy surface: `#011627`.
- Header gradient endpoints: `#02162e` and `#153147`.
- White paper (`--ivory`): `#ffffff`.
- Gold lettering: `#cf8b19`; brighter gold CTA: `#f3bc5f`.
- Muted gold/dividers: `#b49865`.

The prior green values in the base CSS have been replaced, and the new design system is applied to public pages, every member view, checkout/product previews, all dialogs, legal/newsletter pages, and the administrator workspace. Semantic error colors remain distinguishable. Some legacy variable/class names remain for compatibility but resolve to the new navy/white/gold system.

## Intentional functional additions

- FAQ follows Contact in desktop, mobile, and footer navigation.
- An account icon preserves account access without adding a large extra label to the reference masthead.
- The footer's **Explore the vault** menu retains the Knowledge Hub, Quotes Library, personal vault, and newsletter.
- Footer utility icons perform real search/newsletter/share/back-to-top actions; they do not pretend to link to unconfigured social profiles.
- The Reflection illustration is a real link to the Reflection form.
- The featured planner and both editions use real catalog records. Legacy product links continue to work.

## New screens

About, Reflection, Contact, and FAQ use a navy title band, gold emphasis, light content surfaces (the About purpose band is `#ece8de`; Reflection and Contact wrap white cards in `#EBE7DF`), serif headings, thin gold dividers, and gold CTAs. Contact/Reflection submissions are private, validated, consent-recorded database entries. The administrator inbox supports review, archive, and confirmed deletion.

## Reference artwork resolution

The supplied reference is a compressed 853px-wide JPEG. In release 2.4, its artwork is preserved and upscaled/sharpened into responsive 4K-sized files; no generative scene recreation or color grading was used. The header and footer logo comes from the separate transparent master at `resources/brand/logo-master.png`. The original cover/scene detail remains limited by the screenshot; true native-resolution source artwork can improve it further. See CART-AND-HD.md.

## Verification

`npm run test:reference` checks the homepage band geometry and sampled colors, verifies FAQ adjacency, exercises both public forms and private inbox controls, and checks horizontal overflow across 17 routes at 1440, 853, 390, and 320 pixels. Screenshot review covers the homepage and the other public, member, product, and administrator screens.
