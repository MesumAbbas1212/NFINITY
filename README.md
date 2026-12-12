# NFYNYTY VAULT

## Purpose Beyond Categories. Ideas Into Solutions.

**Release 2.4 · Cart and preserved-artwork HD update · Download revision v9 · SQLite schema 3**

A complete React/Express/SQLite website. The homepage has been rebuilt against the supplied navy-and-gold reference, and the same visual system is applied to every public page, account, checkout, dialog, and administrator screen. The previously removed partnership program remains absent.

### Explore the preview

The primary navigation is **Home · Products · About · Reflection · Contact · FAQ**. FAQ is immediately after Contact on desktop, mobile, and in the footer.

Use the account icon in the header to sign in. In demo mode, choose **Member** or **Admin**. These are shared test accounts—use sample information only. Create your own free account to test passwords and authenticator-based two-factor login.

The Knowledge Hub, Quotes Library, personal vault, and newsletter are available through **Explore the vault** in the footer. Site search is available from the footer, the mobile header, or **Control/Command-K**.

## Included features

- Reference homepage: mountain hero, “More Than Just Products” value pillars, The Hard Thing First feature, and the Reflection invitation.
- Products: Standard/Premium editions of **The Hard Thing First**, independently priced USD/PKR catalog, previews, demo checkout, order history, and protected PDF downloads.
- About: the full supplied brand overview in an independently scrollable reading pane. The headings remain outside the scroll area, with text/image columns aligned at 480px. Values, the product beginning, and learning links remain available.
- Reflection: private idea submissions, optional name/email, category, consent, and a receipt reference.
- Contact: validated messages saved to the private studio inbox, with a receipt reference.
- FAQ: 41 numbered answers across 8 topics, imported from the supplied revised PDF, with search, deep links, and matching product FAQ excerpts.
- Member accounts: registration/login/logout, bookmarks, reading history, profile, password updates, and optional TOTP two-factor authentication.
- Administrator: article/quote editing and publishing, catalog prices/visibility, orders/reversals, newsletter export, activity logs, and a **Studio inbox** for reading, reviewing, archiving, and deleting messages.
- Real database persistence, role/ownership authorization, input validation, request-origin checks, rate limits, HTTP-only sessions, hashed passwords/session tokens, and encrypted authenticator secrets.
- Production route metadata, canonical links, sitemap, correct 404s, and noindex preview behavior.
- Original fonts are self-hosted. Reference logo, mountain scenes, and planner artwork are packaged locally.

## Run locally

Requires **Node.js 20.20+ or 22**.

```bash
cd nfynyt-vault
npm ci
npm run dev
```

Open `http://localhost:3000`. The frontend and backend share one origin; the server binds to `0.0.0.0`.

Configuration is optional for local preview:

```bash
cp .env.example .env
# Edit values as needed.
npm run dev
```

The database is created at `data/vault.sqlite`. Packaged PDFs are copied into `data/downloads/` when missing. Site content is seeded once, not repopulated when an administrator later deletes it.

### Production-built preview

```bash
npm run build
DEMO_MODE=true npm start
```

This runs the optimized website and database with clearly simulated checkout and shared preview logins. It is **not** a live commercial payment deployment.

## Product presentation, cart, and HD artwork

The product-detail screen no longer shows the Standard/Premium selector or price block. Its main action is **Add to cart**. The brand label is bold 13px, and all product-information section headings are bold 13px in `#b57e31`. Internal product identities and prices are retained; prices are clearly shown in the cart and checkout.

The cart stores only selected product IDs in browser local storage, survives a refresh, prevents duplicate copies, and supports removal. A server quote supplies current catalog prices. Checkout requires an account, verifies active items and prices on the server, and writes all orders atomically. Reusing the same cart checkout reference does not create duplicate orders. Mixed/changed requests or another user's checkout reference are rejected. Single-item checkout opens its receipt; multiple items open the protected downloads in the personal vault. **Payment is still simulated.** Cart selections are browser-local, not an account-synchronized cart service.

The existing artwork was preserved and enlarged/sharpened into responsive, 4K-sized WebP assets. **This is upscaling, not recovery of genuine native-4K detail.** The header and footer use the transparent logo from `resources/brand/logo-master.png`. The favicon uses only its infinity mark. Responsive sources are reused across Home, About, product cards, the gallery, cart, and checkout. The embedded lettering/artwork has not been generatively redesigned.

See `docs/CART-AND-HD.md`. The downloadable product PDFs and their backend prices are unchanged.

## Product media gallery

Both product editions use a 50/50 desktop grid with the gallery on the left and a single product-details column on the right. CSS grid stretching keeps both columns the same height without fixed measurements or layout listeners. On small screens, the gallery stacks above the details.

Each internal product record still has exactly five previews: the existing cover, three actual sample PDF pages, and a playable **16-second silent MP4**. Standard shows daily/weekly/monthly pages; Premium shows Excuse Breaker/Focus/Reset pages. Thumbnails switch on click or deliberate mouse hover, support arrow-key navigation, and have a visible selected state. Images can be enlarged. Video has native playback/seeking controls, never autoplays, and pauses on media changes, product changes, and purchase/preview dialogs.

The gallery uses `#081627` navy and `#F5B862` gold accents. The gallery and preview dialog remain functional; pricing and purchase confirmation now live in the cart and checkout. The right-hand description now uses the complete supplied product-information PDF, as described below. Product files and preview assets are unchanged.

Media is local in `public/media/planner/`. See `docs/PRODUCT-GALLERY.md` for replacing assets. No video hosting or paid service is required.

## Complete product information

The right column on both product editions now contains all six sections from `NFYNYTY_VAULT_Product_Information_Professional_Revised.pdf`, including the three barrier groups, target audience, 13 included elements, and core-principle list. The old short description and five-item checklist have been removed from that column.

`shared/product-information.js` holds the complete source copy. `ProductInformation.jsx` presents it in a keyboard-accessible, independently scrollable panel so the 50/50 gallery stays balanced and the title and Add to cart action remain outside the reading area. All content is present—not summarized—and print styles expose it in full.

To check the source against the PDF, install `pypdf` and run `python scripts/check-product-information.py`. The preview still supplies sample PDFs rather than the complete final system described in the product document.

## About-page reading pane

The “THE PURPOSE BEHIND THE VAULT” section uses the exact overview pasted in the change request, including all five Vault descriptions. Its headings stay above the scrollable body, and the full left column and mountain image share a 480px height. The reading pane uses a thin `#d4af37` scrollbar, contained wheel scrolling, and keyboard access. Mobile layouts retain their responsive stacking, and printing exposes the full text.

The content lives in `src/content/brand-overview.js`, rendered by `src/components/BrandOverview.jsx`. Change `--brand-story-height` in `src/theme/reference.css` to resize both columns together. See `docs/ABOUT-OVERVIEW.md`.

## Revised FAQ content

`shared/faq-content.js` is the single source for the FAQ page, product-page excerpts, site-search results, and FAQ structured data. The supplied revised PDF is preserved in `resources/content/`. All 41 numbered questions and answers retain the source wording, with line wraps normalized.

The PDF's “Before Publishing” notes are an owner checklist in `docs/FAQ-PUBLISHING-CHECKLIST.md`, not a public question. Demo notices remain separate from the authored answers. Importing the FAQ does not create the final full product, activate payments, or invent operational policies. The existing sample PDFs remain unchanged.

To verify the content against the PDF, install `pypdf` and run `python scripts/import-faq.py --check`.

## Reference fidelity and motion

`src/theme/palette.json` records the reference palette with the current white and gold brand overrides:

| Role             | Color                 |
| ---------------- | --------------------- |
| Navy             | `#031c30`             |
| Deep navy        | `#011627`             |
| Header endpoints | `#02162e` → `#153147` |
| White paper      | `#ffffff`             |
| Gold             | `#cf8b19`             |
| Bright CTA gold  | `#f3bc5f`             |

The desktop homepage follows the 853×1280 reference composition. The site uses live HTML text, links, and forms—not a screenshot pretending to be a website. `src/theme/reference.css` applies the design to all other screens and includes responsive adaptations.

Motion is restrained and cinematic: 1.4-second typography, 150ms stagger groups, 1.8-second hero/feature scene entrances, gold hover fills/arrow glides, and 600ms page cross-fades. Reduced-motion, keyboard-focus, and print fallbacks remain supported. Forms and administrator operations are not delayed by decorative scroll reveals. No runtime animation library is required.

See [docs/DESIGN.md](docs/DESIGN.md) and [docs/ANIMATIONS.md](docs/ANIMATIONS.md).

## Updating an existing installation

1. Back up your existing database and download files.
2. Preserve `data/`, `.env`, and the existing encryption key. **Do not overwrite a customer database with the clean starter database from the ZIP.**
3. Replace the application source, run `npm ci`, and rebuild.
4. Restart the server.

Schema 3 adds the private studio inbox and updates the two shipped planner products to The Hard Thing First. It preserves product IDs, prices, visibility, existing order ownership, account IDs, passwords, and saved content. The earlier Member/Admin-only migration remains in place for older installations.

Old `/tools` and `/tools/daily-discipline-planner…` links redirect to the current product URLs. Original sample PDFs are upgraded to the navy/gold branding; unrelated custom PDFs are not overwritten.

## Payments and email boundaries

**Checkout is simulated. No card, wallet, or bank payment is collected.** No payment credentials are requested. Live mode fails closed until real provider processing and signed webhook verification are implemented.

Contact and Reflection forms **do save messages to SQLite**, and administrators can manage them in **Studio inbox**. They do not send email. Newsletter signup saves consent and provides a direct worksheet download; it also does not send email. The UI makes these preview limitations explicit.

Before live commerce, implement merchant checkout, verified transaction/webhook records, amount/currency checks, duplicate-event handling, actual refunds, reconciliation, tax/fee rules, and support procedures. Configure email delivery, sender verification, email verification/password recovery, and operational inbox monitoring as appropriate.

## Production deployment

- Use a Node-capable server with persistent disk storage. Do not keep SQLite on an ephemeral serverless filesystem.
- Set `DEMO_MODE=false` to disable shared demo access.
- Set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` (at least 12 characters) to create your real administrator.
- Set `PUBLIC_URL` to the canonical HTTPS origin.
- Preserve a stable `DATA_ENCRYPTION_KEY` (64 hexadecimal characters), preferably in a secret manager. If the database already contains encrypted secrets, keep its original key rather than generating a replacement.
- For a new installation, a key can be generated with:

  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

- Run behind an HTTPS reverse proxy and process manager. The server trusts one proxy hop; configure this to match your actual trusted infrastructure.
- Keep `data/` private. Enable two-factor authentication for the real administrator.
- Complete the launch checklist below before accepting real customers or payments.

### Docker

```bash
docker build -t nfynyty-vault .
# Configure .env for the intended mode and administrator first.
docker run --name nfynyty-vault --restart unless-stopped \
  -p 3000:3000 --env-file .env \
  -v nfynyty-data:/app/data nfynyty-vault
```

Set `DATA_DIR=/app/data` in Docker. Use one application instance against a local SQLite disk. For multiple backend instances, choose an appropriate managed database rather than sharing SQLite over a network filesystem.

## Backups and restoration

```bash
npm run backup
```

The script uses SQLite's online backup API, checks integrity, copies downloads, and creates a checksum manifest. It retains the newest seven backups by default. The encryption key is **not** included and must be preserved separately.

Daily scheduling and encrypted off-host copies must be configured on your actual host. A local copy on the same disk is not disaster recovery. Example cron entry:

```cron
0 2 * * * cd /srv/nfynyty-vault && /usr/bin/npm run backup >> /var/log/nfynyty-backup.log 2>&1
```

To restore: stop the app, preserve a rollback copy, restore the database and downloads, remove stale `-wal`/`-shm` files only while stopped, restore the same encryption key, then restart and verify accounts/downloads. Test this procedure before relying on your backups.

## Tests

Run against a **local demo server**, never a live customer database:

```bash
npm test
npm run test:migration
npx playwright install --with-deps chromium
npm run test:browser
npm run test:reference
npm run test:motion
npm run test:faq
npm run test:about
npm run test:gallery
npm run test:product-info
npm run test:cart
npm run test:assets
```

- API suite: account/security boundaries, content, bookmarks, reading, orders/downloads, reversals, TOTP, newsletter, metadata, retired-route checks.
- Migration suites: data preservation, role cleanup, branding/price/ownership preservation, safe repeat runs, and custom PDF protection.
- Browser journeys: registration, saved content, search, product previews, checkout/download, and admin publishing/order controls.
- Reference suite: sampled palette, homepage section geometry, navigation order, Contact/Reflection receipts, private inbox operations, FAQ filtering, and 68 page/viewport combinations.
- Motion suite: exact timing, compositing-only properties, route lifecycle, keyboard/reduced-motion behavior, fallback, printing, and mobile navigation.

Fixtures are uniquely prefixed and cleaned up. Screenshots/downloads go to `qa-artifacts/` and are not included in the release ZIP. Run suites individually; aggressive simultaneous test traffic can legitimately trigger the API's rate limits.

## Before public launch

- [ ] Configure real merchant payment processing and signed webhooks; keep checkout disabled until verified.
- [ ] Configure outbound email and monitor the private studio inbox. Add account recovery/email verification as needed.
- [ ] Finalize business identity, support/privacy contacts, refund terms, submission handling, taxes, and applicable legal policies. Current policies are clearly labelled draft preview policies.
- [ ] Use a real administrator with two-factor authentication and disable demo access.
- [ ] Configure TLS/DNS, firewall/WAF as desired, monitoring, alerts, vulnerability updates, and off-host backup schedules.
- [ ] Define data-retention and deletion/anonymization procedures, including Contact and Reflection submissions.
- [ ] Test backup restoration with the correct encryption key.
- [ ] Review prices, content, source attributions, and digital-product licensing before publication.

## Project map

```text
src/pages/             Public, member, legal, and administrator pages
src/components/        Studio layout and private inbox interface
src/theme/             Reference design system and sampled palette
src/motion/            Accessible cinematic reveal and route transitions
shared/                Single-source revised FAQ content used by client and server
server/                API, database, authentication, encryption, and metadata
server/migrations/     Backward-compatible schema upgrades
public/                Local images, fonts, logo, and favicon
resources/             Packaged PDFs and the supplied design reference
scripts/               Tests, backup utility, and reproducible asset generation
data/                  Private live database, key, and protected downloads
docs/                  Design and animation documentation
```

Fonts retain their included licenses. The original learning-library photographs were generated for the earlier implementation. The new brand artwork is derived from the user-supplied design reference. No external analytics or advertising scripts are included.
