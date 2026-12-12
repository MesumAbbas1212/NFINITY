# Complete right-hand product information

Source: `resources/content/NFYNYTY_VAULT_Product_Information_Professional_Revised.pdf`.

The full three-page source is reproduced in the right-hand product column:

1. The System
2. What Sets It Apart
3. The Barriers It Addresses — Procrastination, Loss of Focus, Fell Off Track
4. Who It Is Designed For
5. What It Includes
6. The Core Principle

All paragraphs, labels, and bullets are retained. The existing short description and checklist are no longer rendered in that column. The existing title styling remains, with the source's subtitle beneath it. Release 2.4 hides the edition selector and price block on the product screen at the owner’s request. Add to cart opens the cart; the unchanged backend prices appear there and at checkout.

## Structure

- `shared/product-information.js` — authoritative content and a plain-text verification helper.
- `src/components/ProductInformation.jsx` — semantic sections, headings, paragraphs, and lists.
- `src/theme/product-information.css` — a 350px desktop / 340px mobile reading viewport, matching gold scrollbar, and print rules.
- `src/pages/Shop.jsx` — mounts the information panel on the right without duplicating the details block.

The reading viewport prevents the entire three-page document from stretching the main product gallery into a very tall block. All six sections remain accessible by scrolling. Title and Add to cart stay outside the scroll area. The left gallery continues to match the full right column's height through the existing 50/50 grid.

The panel uses the existing `data-quiet-scroll` snapshot support, excludes its text from decorative reveal animations, contains scroll chaining, supports keyboard reading, and expands fully when printing.

## Important boundary

The document describes the intended full system. The website preview still delivers the existing sample PDF files; this copy update does not generate or replace the final commercial product. A separate preview notice remains beside checkout.

## Verification

```bash
python -m pip install pypdf
python scripts/check-product-information.py
npm run test:product-info
```

The Python check compares the full text against the supplied PDF. The browser test verifies both editions, all six sections and 45 bullets, removed placeholder copy, inner scrolling, fixed surrounding controls, 50/50 sizing, mobile layout, route transitions, and complete printing.
