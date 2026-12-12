# Cart, product cleanup, and preserved-artwork HD update

## Product screen

- No Standard/Premium selector or visible edition label in the main gallery.
- No USD/PKR price block in the product-details column.
- Primary action: **Add to cart**.
- `NFYNYTY VAULT` above the title: 13px, weight 700.
- Product-information `h3` and `h4` headings: 13px, weight 700, `#b57e31`.
- The full supplied product information, five media previews, and inner reader are retained.

The catalog/underlying SKUs are not deleted, so existing orders and downloads keep their identities. Prices remain visible in the cart and checkout. The preview/working-copy labels in gallery UI/video are neutral; downloadable files themselves are unchanged.

## Real cart behavior

`src/cart/CartContext.jsx` stores a unique list of product IDs in `nfynyty_cart_v1`. It stores no price, personal information, password, or payment credential. Blocked storage gracefully falls back to in-memory use. It is a browser-local cart, not a cross-device account cart.

- `/cart` reviews/removes items and shows authoritative prices from `POST /api/cart/quote`.
- Guests can add items before signing in.
- Checkout requires authentication.
- `POST /api/cart/checkout` validates IDs/method/currency and computes prices from active database records.
- All order records are created in one SQLite transaction. An invalid item creates no partial order.
- Idempotency uses the existing orders table with a `cart:<UUID>:<product ID>` key namespace. Same-request retries return the existing orders; changed payloads or cross-user reuse are rejected.
- Successful items are removed from the browser cart. Downloads remain protected by the existing ownership/status checks.
- There is no schema migration, live payment processing, or email sending in this update.

## Image fidelity and limitations

The owner selected **preserve the exact artwork**, rather than recreate it with a generative model. Therefore:

- The original scenes and lettering remain; images are Lanczos-upscaled with restrained sharpening, not reimagined.
- The wide artwork has 3840px-wide variants. The portrait cover reaches a 3840px long edge.
- Smaller responsive variants reduce unnecessary downloads.
- WebP delivery is optimized at high quality; there is no color grading or scene redesign.
- The header and footer use the 1550×843 crop of `resources/brand/logo-master.png`. The supplied 2000×2000 PNG is already transparent; no background removal is needed.
- The PNG fallback preserves that crop. The responsive WebPs are 360×196, 720×392 and 1440×783. The 512×512 transparent favicon uses the infinity mark alone.

**4K-sized output is not native-4K detail.** The original screenshot still limits the texture and embedded type detail available in the mountain, reflection, and cover imagery. Native source photographs/cover artwork would improve them further.

## Files

- `src/cart/CartContext.jsx`, `src/pages/Cart.jsx`, `src/theme/cart.css`
- `src/content/reference-artwork.js` — shared responsive image descriptors
- `public/images/reference-hd/` — responsive WebP assets and generation manifest
- `resources/original-artwork/` — preserved original sources
- `scripts/create-hd-assets.py` — reproducible upscaling/logo preparation
- `scripts/create-product-media.py` — edition-neutral sample page/video previews
- `scripts/cart-test.js`, `scripts/assets-test.js`

To rebuild just the logo, favicon and logo manifest entry, run `python3 scripts/create-hd-assets.py --logo-only` with Pillow and WebP support.

The image preparation scripts require Pillow, NumPy, OpenCV, PyMuPDF, and imageio-ffmpeg. Their generated assets are already included; ordinary Node deployment does not require Python.
