# The database behind the vault

**Engine:** SQLite via `better-sqlite3`. Foreign keys enabled, WAL journaling, busy timeout. **Current schema version: 3.** The runtime database and download files are private.

## Table map

| Table             | Purpose                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------ |
| `users`           | Unique case-insensitive email, name, bcrypt password hash, Member/Admin role, encrypted TOTP/pending secrets |
| `sessions`        | Hashed session token, owning user, expiration; raw tokens exist only in HTTP-only cookies                    |
| `articles`        | Unique slug, safe content blocks, category, image, reading time, draft/published status, featured flag       |
| `quotes`          | Text, author, topic, original source/translation                                                             |
| `saved_items`     | Unique user + article/quote + resource ID; resources checked before saving                                   |
| `reading_history` | One completion record per user/article                                                                       |
| `products`        | Standard/Premium planners, independent integer USD/PKR prices, features, protected filename, visibility      |
| `orders`          | Server order ID, user/product, integer total, currency, payment method, status, unique idempotency key       |
| `subscribers`     | Unique email, active consent state, signup date, source                                                      |
| `activity_logs`   | Actor, account/content/order action, short detail, timestamp; no passwords or codes                          |
| `inbox_messages`  | Private Contact/Reflection submissions, consent, receipt references, and review status                       |
| `settings`        | Seed-once content flag and site settings                                                                     |

Fresh installations create these 12 application tables. Initial articles, quotes, and products are seeded once, not recreated if the administrator later deletes them. Only two account roles and two shared preview logins exist: **Member** and **Admin**.

## Studio inbox

`inbox_messages` stores private Contact messages and Reflection submissions: unique receipt reference, kind, optional owning user, name/email, subject/category, message, new/reviewed/archived state, consent version, and timestamps. Public routes accept submissions but do not expose inbox contents. Every inbox read/update/delete route requires an administrator. The website does not send email.

## Brand upgrade (schema 3)

`003-purpose-brand.js` updates the shipped product names/slugs to **The Hard Thing First** while preserving product IDs, prices, visibility, download filenames, and existing order ownership. Old `/tools` URLs redirect to canonical product pages. Original sample PDFs are upgraded; unrelated custom PDFs are not overwritten. The upgrade is idempotent.

## Updating an older database

`server/migrations/002-core-membership.js` runs automatically on startup. It removes retired tables and account fields, rebuilds the role constraint, and preserves customer IDs, order ownership, passwords, two-factor secrets, saved resources, reading history, and ordinary member/admin sessions. Existing customer accounts are retained as members. The unused legacy sample account is removed; if it owns purchases, its data is retained instead.

The upgrade is transactional, checks foreign-key integrity before committing, preserves the auto-increment high-water mark, and is safe to run more than once. It revokes sessions associated with a retired role. A companion middleware expires obsolete browser cookies; no new tracking cookies are created. Retired table names in this migration exist only for removal, not as enabled application features.

Back up before upgrading. Keep the same `DATA_ENCRYPTION_KEY` or private `data/.encryption-key`. Do not replace an existing customer database with the clean starter database from the ZIP.

## Prices and checkout

All monetary values are **integer hundredths of the stated currency**. USD 12 = 1200; PKR 3390 = 339000. Currency prices are configured independently, not converted by a live exchange rate.

The server reads the active product price. A client-supplied total is ignored. A checkout idempotency key produces only one order, even when submitted again. USD and PKR remain separate in reporting.

```text
Authenticated demo checkout → paid_demo → owner-only PDF access
Administrator reversal      → refunded_demo → PDF access revoked
```

Orders remain in purchase history after reversal. Reversing one order does not change another order's access. An already reversed order cannot be reversed again. No real payment or refund occurs in demo mode. Production checkout remains disabled until provider processing and signed webhooks are implemented.

## Authorization and security

- Published content, active catalog, and newsletter forms are public.
- Saved items, reading history, profile, orders, and downloads require the owning member.
- All `/api/admin/*` routes require a server-verified administrator session.
- Downloads use server-owned filenames and check both ownership and order status.
- Passwords use bcrypt hashes; session tokens use SHA-256 hashes.
- TOTP secrets use AES-256-GCM encryption. Preserve the encryption key across deployment and restoration.
- HTTP-only, same-site session cookies, request-origin checks, a required custom header on mutations, validation, and rate limiting protect the API.
- Rate limiting is in-process; use a shared store if moving to multiple application instances.
- The site sets no analytics or marketing cookies.

## Backups and tests

`npm run backup` uses SQLite's online backup API, verifies integrity, copies download files, and writes a checksum manifest. The encryption key must be preserved separately. See `README.md` for scheduling and restore instructions.

`npm run test:migration` verifies preservation, clean schema constraints, rollback, and repeat-run safety. The API and browser suites test normal member/admin use and confirm that retired URLs do not reactivate removed functionality. Never run fixture-producing tests against a real store.
