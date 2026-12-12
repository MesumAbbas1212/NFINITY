import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
const base = process.env.TEST_URL || "http://localhost:3000";
const prefix = "brandqa-" + Date.now();
const errors = [];
const output = path.resolve("qa-artifacts/reference");
fs.mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 853, height: 1280 },
  reducedMotion: "reduce",
});
const page = await context.newPage();
page.on("pageerror", (e) => errors.push(e.message));
const go = async (route) => {
  const r = await page.goto(base + route, { waitUntil: "networkidle" });
  assert.equal(r.status(), 200, route);
};
const request = async (url, method = "GET", data) =>
  context.request.fetch(base + url, {
    method,
    headers: { "X-Vault-Request": "1" },
    data,
  });
try {
  await go("/");
  await page.evaluate(() => document.fonts.ready);
  assert.deepEqual(await page.locator(".desktop-nav>a").allTextContents(), [
    "Home",
    "Products",
    "About",
    "Reflection",
    "Contact",
    "FAQ",
  ]);
  const boxes = await page.evaluate(() =>
    [
      ...document.querySelectorAll(
        ".site-header,.reference-hero,.purpose-section,.reference-feature,.reference-ideas,.reference-footer",
      ),
    ].map((e) => ({
      y: e.getBoundingClientRect().y,
      h: e.getBoundingClientRect().height,
    })),
  );
  const expectedY = [0, 63, 449, 691, 997, 1177],
    expectedH = [63, 386, 242, 306, 180, 103];
  boxes.forEach((b, i) => {
    assert(Math.abs(b.y - expectedY[i]) < 2);
    assert(Math.abs(b.h - expectedH[i]) < 2);
  });
  const palette = await page.evaluate(() => ({
    navy: getComputedStyle(document.documentElement)
      .getPropertyValue("--navy")
      .trim(),
    gold: getComputedStyle(document.documentElement)
      .getPropertyValue("--gold")
      .trim(),
    paper: getComputedStyle(document.querySelector(".purpose-section"))
      .backgroundColor,
    footer: getComputedStyle(document.querySelector(".reference-footer"))
      .backgroundColor,
  }));
  assert.equal(palette.navy, "#031c30");
  const brand = JSON.parse(fs.readFileSync("src/theme/palette.json", "utf8"));
  assert.equal(brand.ivory, "#ffffff");
  assert.equal(brand.gold, "#cf8b19");
  assert.equal(palette.gold, brand.gold);
  assert.equal(palette.paper, "rgb(255, 255, 255)");
  assert.equal(palette.footer, "rgb(3, 28, 48)");
  await expect(page.locator(".hero-copy")).toContainText(
    "the people it serves, giving them a voice",
  );
  assert(
    !(await page.locator(".hero-copy").innerText()).includes("serves—giving"),
  );
  await page.screenshot({
    path: path.join(output, "home-final-853.png"),
    fullPage: true,
  });
  console.log(
    "✓ Reference composition at 853px, brand palette, original artwork, and FAQ placement",
  );

  await go("/reflection");
  await page
    .getByLabel("Your name (optional)", { exact: true })
    .fill(prefix + " Ideas");
  await page
    .getByLabel("Email address (optional)", { exact: true })
    .fill(prefix + "@example.test");
  await page.getByLabel("Where does your idea fit?").selectOption("Creativity");
  await page
    .getByLabel("Your idea or reflection", { exact: true })
    .fill(
      prefix +
        " A simple creative planning worksheet would help me turn an idea into one useful daily action.",
    );
  await page.locator("input[type=checkbox]").check();
  await page
    .getByRole("button", { name: "Share my idea", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your idea has a place here." }),
  ).toBeVisible();
  const reflectionRef = await page
    .locator(".message-reference strong")
    .textContent();
  assert.match(reflectionRef, /^NV-R-/);
  await go("/contact");
  await expect(
    page.getByText("So our team knows who is reaching out.", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Your name", { exact: true }).fill(prefix + " Contact");
  await page
    .getByLabel("Email address", { exact: true })
    .fill(prefix + "@example.test");
  await page
    .getByLabel("Subject", { exact: true })
    .selectOption("Product support");
  await page
    .getByLabel("Your message", { exact: true })
    .fill(
      prefix +
        " I would like help finding the Standard planner download in my personal vault.",
    );
  await page.locator("input[type=checkbox]").check();
  await page
    .getByRole("button", { name: "Send to NFYNYTY VAULT", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your message is with the studio." }),
  ).toBeVisible();
  const contactRef = await page
    .locator(".message-reference strong")
    .textContent();
  assert.match(contactRef, /^NV-C-/);
  await go("/faq");
  await expect(
    page
      .locator(".faq-contact-banner")
      .getByRole("link", { name: "Contact NFYNYTY VAULT", exact: true }),
  ).toBeVisible();
  let r = await request("/api/admin/inbox");
  assert.equal(r.status(), 401);
  r = await request("/api/contact", "POST", {
    name: "A",
    email: "invalid",
    message: "short",
    agreement: false,
  });
  assert.equal(r.status(), 400);
  r = await request("/api/reflections", "POST", {
    category: "Creativity",
    message: prefix + " A useful anonymous idea for a calmer workflow.",
    agreement: true,
  });
  assert.equal(r.status(), 201);
  console.log(
    "✓ Contact and Reflection forms persist privately; validation and unauthenticated inbox access checks",
  );

  r = await request("/api/auth/demo", "POST", { role: "admin" });
  assert.equal(r.status(), 200);
  await go("/admin?tab=inbox");
  await page.getByLabel("Search studio inbox").fill(prefix);
  await expect(
    page.getByRole("button", {
      name: "Read message " + contactRef,
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: "Read message " + reflectionRef,
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Read message " + contactRef, exact: true })
    .click();
  await page
    .getByLabel("Message status", { exact: true })
    .selectOption("reviewed");
  await page.getByRole("button", { name: "Save status", exact: true }).click();
  await expect(
    page.getByText("Message status updated.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  const inbox = await (await request("/api/admin/inbox")).json();
  assert.equal(
    inbox.messages.find((m) => m.reference === contactRef).status,
    "reviewed",
  );
  await page
    .getByRole("button", { name: "Read message " + reflectionRef, exact: true })
    .click();
  await page
    .getByLabel("Message status", { exact: true })
    .selectOption("archived");
  await page.getByRole("button", { name: "Save status", exact: true }).click();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await page
    .getByRole("button", { name: "Read message " + contactRef, exact: true })
    .click();
  await page
    .getByRole("button", { name: "Delete message", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Delete permanently", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Read message " + contactRef,
      exact: true,
    }),
  ).toHaveCount(0);
  console.log(
    "✓ Admin inbox viewing, review/archive status changes, and confirmed deletion",
  );

  await go("/faq");
  await page.getByLabel("Search frequently asked questions").fill("physical");
  await expect(page.locator(".faq-page-answers .faq-item")).toHaveCount(1);
  await page
    .getByRole("button", {
      name: "Is it a physical product?",
      exact: true,
    })
    .click();
  await expect(
    page.getByText(/No. THE HARD THING FIRST is a digital product/),
  ).toBeVisible();
  await page.getByLabel("Search frequently asked questions").fill("");
  await page
    .getByRole("button", { name: "Ownership & use", exact: true })
    .click();
  await expect(page.locator(".faq-page-answers .faq-item")).toHaveCount(5);
  const old = await context.request.get(
    base + "/tools/daily-discipline-planner",
    { maxRedirects: 0 },
  );
  assert.equal(old.status(), 308);
  assert.equal(old.headers().location, "/products/the-hard-thing-first");
  const products = await (await request("/api/products")).json();
  assert(products.products.every((p) => p.name === "The Hard Thing First"));
  console.log(
    "✓ Searchable/category-filtered FAQ, canonical product paths, old-link redirects, and live catalog branding",
  );

  for (const width of [1440, 853, 390, 320]) {
    await page.setViewportSize({ width, height: width > 780 ? 1000 : 844 });
    for (const route of [
      "/",
      "/products",
      "/products/the-hard-thing-first",
      "/products/the-hard-thing-first-premium",
      "/about",
      "/reflection",
      "/contact",
      "/faq",
      "/knowledge",
      "/quotes",
      "/newsletter",
      "/vault",
      "/settings",
      "/admin",
      "/admin?tab=inbox",
      "/admin?tab=products",
      "/legal/privacy",
    ]) {
      await go(route);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `${width}px overflow on ${route}`,
      );
      assert.equal(
        await page.evaluate(
          () => getComputedStyle(document.body).backgroundColor,
        ),
        "rgb(255, 255, 255)",
      );
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await go("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  const labels = await page.locator(".mobile-nav>a").allTextContents();
  assert(labels[4].startsWith("Contact") && labels[5].startsWith("FAQ"));
  await page
    .locator(".mobile-nav")
    .getByRole("link", { name: "FAQ", exact: false })
    .click();
  await page.waitForURL("**/faq");
  await expect(
    page.getByRole("heading", { name: /Good questions/ }),
  ).toBeVisible();
  console.log(
    "✓ Consistent theme and no horizontal overflow across 68 page/viewport combinations; mobile navigation",
  );
  assert.deepEqual(errors, []);
  console.log(
    "\nPASS — reference redesign and private inbox journeys; no JavaScript runtime errors.",
  );
} finally {
  await browser.close();
  if (new URL(base).hostname === "localhost") {
    const db = new Database(
      path.resolve(process.env.DATA_DIR || "data", "vault.sqlite"),
    );
    const refs = db
      .prepare("SELECT reference FROM inbox_messages WHERE message LIKE ?")
      .all(prefix + "%")
      .map((r) => r.reference);
    db.prepare("DELETE FROM inbox_messages WHERE message LIKE ?").run(
      prefix + "%",
    );
    for (const ref of refs)
      db.prepare("DELETE FROM activity_logs WHERE detail LIKE ?").run(
        ref + "%",
      );
    db.close();
  }
}
