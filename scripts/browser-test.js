import { chromium, expect } from "@playwright/test";
import fs from "node:fs";
import Database from "better-sqlite3";
import path from "node:path";
const base = process.env.TEST_URL || "http://localhost:3000";
const prefix = "browserqa-" + Date.now();
const output = path.resolve(process.env.QA_DIR || "qa-artifacts");
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  permissions: ["clipboard-read", "clipboard-write"],
});
const page = await context.newPage();
const runtimeErrors = [];
page.on("pageerror", (e) => runtimeErrors.push(e.message));
const go = async (route) => {
  await page.goto(base + route, { waitUntil: "networkidle" });
};
const request = (p, body) =>
  page.evaluate(
    async ({ p, body }) => {
      const r = await fetch(p, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Vault-Request": "1" },
        body: body ? JSON.stringify(body) : undefined,
      });
      return r.json();
    },
    { p, body },
  );
try {
  await go("/knowledge?category=Focus");
  await expect(page.locator(".article-card")).toHaveCount(2);
  await page.locator(".article-card .save-button").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("button", { name: "Create an account", exact: true })
    .click();
  await page.getByLabel("Your name", { exact: true }).fill(prefix + " Reader");
  await page
    .getByLabel("Email address", { exact: true })
    .fill(prefix + "@example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill("A-thoughtful-browser-test-2026");
  await page.getByRole("button", { name: "Create my free account" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator('.save-button[aria-pressed="true"]')).toHaveCount(
    1,
  );
  await page.locator(".article-card h3 a").first().click();
  await expect(
    page.getByRole("button", { name: "Mark as read" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mark as read" }).click();
  await expect(
    page.getByRole("button", { name: "Added to your reading journey" }),
  ).toBeDisabled();
  await go("/vault");
  await expect(page.locator(".vault-article-grid .article-card")).toHaveCount(
    1,
  );
  await page.getByRole("button", { name: /Reading journey/ }).click();
  await expect(page.locator(".reading-history>a")).toHaveCount(1);
  console.log(
    "✓ Browser signup from a bookmark, saved article, and reading journey",
  );

  await go("/quotes?q=NFYNYTY");
  await page.locator(".quote-card .save-button").first().click();
  await expect(
    page.locator('.quote-card .save-button[aria-pressed="true"]'),
  ).toHaveCount(1);
  await page
    .locator('.quote-card button[aria-label="Copy quote"]')
    .first()
    .click();
  await expect(
    page.getByText("Quote copied. Pass a little perspective along."),
  ).toBeVisible();
  await page.keyboard.press("Control+k");
  await page
    .getByRole("textbox", {
      name: "Search articles, quotes, products, and FAQs",
    })
    .fill("focus");
  await expect(page.locator(".search-result").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  console.log("✓ Quote saving/copying and keyboard-driven global search");

  await go("/products/the-hard-thing-first");
  await page.getByRole("button", { name: "Take a look inside" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Weekly", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "A week, thoughtfully." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.waitForURL("**/cart");
  await page.getByRole("button", { name: /PROCEED TO CHECKOUT/i }).click();
  await page.locator(".cart-provider-card", { hasText: "USDT" }).click();
  await expect(page.getByRole("tab", { name: "Crypto" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.getByRole("button", { name: /Pay Now/i }).click();
  await page.waitForURL("**/orders/NV-*");
  const orderId = new URL(page.url()).pathname.split("/").pop();
  await expect(
    page.getByRole("heading", { name: /A little structure/ }),
  ).toBeVisible();
  await expect(page.locator(".order-receipt")).toContainText("Method: Crypto");
  await expect(page.locator(".receipt-item strong")).toHaveText("$30");
  const downloadEvent = page.waitForEvent("download");
  await page
    .getByRole("link", { name: "Download planner", exact: true })
    .click();
  const download = await downloadEvent;
  await download.saveAs(path.join(output, "browser-planner.pdf"));
  if (
    !fs
      .readFileSync(path.join(output, "browser-planner.pdf"))
      .subarray(0, 4)
      .equals(Buffer.from("%PDF"))
  )
    throw new Error("Downloaded file is not PDF");
  await page.screenshot({ path: path.join(output, "order-confirmation.png") });
  await go("/vault?tab=tools");
  await expect(page.locator(".my-tool")).toHaveCount(1);
  console.log(
    "✓ Planner preview, USD/USDT demo checkout, real PDF download, and purchase history",
  );

  await go("/newsletter");
  await page
    .locator("#newsletter-email")
    .fill(prefix + "-newsletter@example.test");
  await page.getByRole("button", { name: "Count me in" }).click();
  await expect(
    page.getByRole("heading", { name: "You’re in good company." }),
  ).toBeVisible();
  await request("/api/auth/logout");
  await go("/");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("button", { name: "Admin", exact: false }).click();
  await page.waitForURL("**/admin");
  await page
    .getByRole("button", { name: "Knowledge Hub", exact: true })
    .click();
  await page.getByRole("button", { name: "New article" }).click();
  const title = prefix + " A considered test idea";
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Article title").fill(title);
  await dialog
    .getByLabel("A short introduction")
    .fill(
      "A browser-tested idea that is written, saved, published, and removed through the actual studio interface.",
    );
  await dialog
    .locator(".article-editor-textarea")
    .fill(
      "A thoughtful test paragraph with enough useful words to form an original idea.\n\n## A small action\n\nChoose one small thing and begin.",
    );
  await dialog.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText(title, { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Edit " + title, exact: true })
    .click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Visibility").selectOption("published");
  await dialog.getByRole("button", { name: "Save & publish" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "View " + title, exact: true }).click();
  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await go("/admin?tab=articles");
  await page
    .getByRole("button", { name: "Delete " + title, exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete article", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText(title, { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Orders", exact: true }).click();
  await page
    .getByRole("button", { name: "Reverse demo order " + orderId, exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Reverse demo order", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Demo reversed")).toBeVisible();
  await page.getByRole("button", { name: "Newsletter", exact: true }).click();
  await expect(
    page.getByText(prefix + "-newsletter@example.test", { exact: true }),
  ).toBeVisible();
  const csvEvent = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export active subscribers" }).click();
  const csv = await csvEvent;
  await csv.saveAs(path.join(output, "browser-subscribers.csv"));
  if (
    !fs
      .readFileSync(path.join(output, "browser-subscribers.csv"), "utf8")
      .includes(prefix)
  )
    throw new Error("CSV data missing");
  console.log(
    "✓ Admin UI: draft → publish → view → delete, order reversal, and subscriber CSV export",
  );

  const obsoleteLinks = page.locator(
    'a[href*="creator"],a[href*="partners"],a[href*="affiliate"]',
  );
  await expect(obsoleteLinks).toHaveCount(0);
  await go("/admin");
  await expect(page.locator(".workspace-sidebar nav button")).toHaveCount(8);
  await expect(
    page.getByRole("button", { name: /Creator|Partner|Payout/i }),
  ).toHaveCount(0);
  await page.screenshot({ path: path.join(output, "admin-updated.png") });

  const network = [];
  page.on("request", (r) => network.push(r.url()));
  await go("/?ref=SAM-GROWS");
  await expect(
    page.locator('a[href*="creator"],a[href*="partners"],a[href*="affiliate"]'),
  ).toHaveCount(0);
  if (network.some((url) => /\/api\/(referrals|creators)/.test(url)))
    throw new Error("Retired tracking request was sent");
  await page.screenshot({
    path: path.join(output, "homepage-updated.png"),
    fullPage: true,
  });
  for (const route of ["/partners", "/creator", "/legal/affiliate"]) {
    const response = await page.goto(base + route, {
      waitUntil: "networkidle",
    });
    await expect(response.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: /Not every path/ }),
    ).toBeVisible();
  }
  await request("/api/auth/logout");
  await go("/");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator(".demo-login button")).toHaveCount(2);
  await expect(
    page.getByRole("button", { name: "Creator", exact: true }),
  ).toHaveCount(0);
  await page.screenshot({ path: path.join(output, "sign-in-updated.png") });
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  console.log(
    "✓ Member/admin-only navigation and sign-in; retired pages and tracking are absent",
  );

  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const mobile = await mobileContext.newPage();
  mobile.on("pageerror", (e) => runtimeErrors.push(e.message));
  for (const width of [390, 320]) {
    await mobile.setViewportSize({ width, height: 844 });
    for (const route of [
      "/",
      "/knowledge",
      "/quotes",
      "/tools",
      "/products/the-hard-thing-first",
      "/about",
      "/legal/terms",
      "/legal/privacy",
    ]) {
      await mobile.goto(base + route, { waitUntil: "networkidle" });
      const overflow = await mobile.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      );
      if (overflow)
        throw new Error(`Horizontal overflow at ${width}px on ${route}`);
    }
  }
  await mobile.setViewportSize({ width: 390, height: 844 });
  await mobile.goto(base, { waitUntil: "networkidle" });
  await mobile.getByRole("button", { name: "Open navigation" }).click();
  await mobile
    .locator(".mobile-nav")
    .getByRole("link", { name: "About", exact: false })
    .click();
  await expect(
    mobile.getByRole("heading", { name: /More Than/ }),
  ).toBeVisible();
  await mobile.evaluate(async () =>
    fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Vault-Request": "1" },
      body: JSON.stringify({ role: "admin" }),
    }),
  );
  for (const route of [
    "/admin",
    "/admin?tab=articles",
    "/admin?tab=products",
    "/admin?tab=orders",
    "/admin?tab=quotes",
    "/admin?tab=subscribers",
    "/vault",
    "/settings",
  ]) {
    await mobile.goto(base + route, { waitUntil: "networkidle" });
    if (
      await mobile.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      )
    )
      throw new Error("Mobile workspace overflow on " + route);
  }
  await mobile.screenshot({ path: path.join(output, "settings-mobile.png") });
  console.log(
    "✓ Mobile menu and 24 responsive public/workspace views at 320px and 390px",
  );
  await expect(runtimeErrors).toEqual([]);
  console.log(
    "\nPASS — browser journeys completed with no JavaScript runtime errors.",
  );
} finally {
  await browser.close();
  if (new URL(base).hostname === "localhost") {
    const db = new Database(
      path.resolve(process.env.DATA_DIR || "data", "vault.sqlite"),
    );
    db.pragma("foreign_keys=ON");
    db.transaction(() => {
      const users = db
        .prepare("SELECT id FROM users WHERE email LIKE ?")
        .all(prefix + "%@example.test");
      for (const u of users) {
        db.prepare("DELETE FROM orders WHERE user_id=?").run(u.id);
        db.prepare("DELETE FROM activity_logs WHERE user_id=?").run(u.id);
        db.prepare("DELETE FROM users WHERE id=?").run(u.id);
      }
      for (const a of db
        .prepare("SELECT id FROM articles WHERE title LIKE ?")
        .all(prefix + "%")) {
        db.prepare(
          "DELETE FROM saved_items WHERE item_type='article' AND item_id=?",
        ).run(a.id);
        db.prepare("DELETE FROM articles WHERE id=?").run(a.id);
      }
      db.prepare("DELETE FROM subscribers WHERE email LIKE ?").run(
        prefix + "%",
      );
      db.prepare("DELETE FROM activity_logs WHERE detail LIKE ?").run(
        "%" + prefix + "%",
      );
    })();
    db.close();
    console.log("Browser QA fixtures cleaned up.");
  }
}
