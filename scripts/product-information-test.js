import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium, expect } from "@playwright/test";
import {
  productInformation,
  productInformationText,
} from "../shared/product-information.js";
const base = process.env.TEST_URL || "http://localhost:3000";
const normalize = (value) => value.replace(/\s+/g, " ").trim();
const expected = normalize(productInformationText(false));
assert.equal(productInformation.sections.length, 6);
assert.deepEqual(
  productInformation.sections.map((s) => s.number),
  [1, 2, 3, 4, 5, 6],
);
assert.equal(productInformation.sections[2].barriers.length, 3);
assert.deepEqual(
  productInformation.sections[2].barriers.map((b) => b.bullets.length),
  [6, 6, 6],
);
assert.equal(productInformation.sections[3].bullets.length, 8);
assert.equal(productInformation.sections[4].bullets.length, 13);
assert.equal(productInformation.sections[5].bullets.length, 6);
fs.mkdirSync("qa-artifacts/product-information", { recursive: true });
const browser = await chromium.launch({ headless: true });
const errors = [];
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1100 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  const go = async (slug) => {
    const r = await page.goto(
      base + (slug ? "/products/" + slug : "/products"),
      {
        waitUntil: "networkidle",
      },
    );
    assert.equal(r.status(), 200);
    await page.evaluate(() => document.fonts.ready);
  };
  const reader = page.getByRole("region", {
    name: "Complete product information",
    exact: true,
  });
  const geometry = () =>
    page.evaluate(() => {
      const r = (selector) => {
        const b = document.querySelector(selector).getBoundingClientRect();
        return { x: b.x, y: b.y, w: b.width, h: b.height, b: b.bottom };
      };
      return {
        left: r(".product-gallery-commerce"),
        right: r(".product-detail-copy"),
        title: r(".product-detail-copy h1"),
        price: r(".product-detail-copy>.button"),
        y: scrollY,
      };
    });
  for (const slug of [
    "",
    "the-hard-thing-first",
    "the-hard-thing-first-premium",
  ]) {
    await go(slug);
    await expect(page.locator("#product-information-heading")).toHaveText(
      "Product Details",
    );
    await expect(page.locator(".product-grid")).toHaveCount(0);
    await expect(page.locator(".product-detail-copy")).toHaveCount(1);
    await expect(page.locator(".product-information-section")).toHaveCount(6);
    assert.equal(normalize(await reader.innerText()), expected);
    await expect(page.locator(".product-information-subtitle")).toHaveText(
      productInformation.subtitle,
    );
    await expect(page.locator(".product-summary-card")).toHaveCount(1);
    await expect(page.locator(".product-summary-column")).toHaveCount(3);
    await expect(page.locator(".product-summary-tag")).toHaveText([
      "Procrastination",
      "Loss of Focus",
      "Falling Off Track",
    ]);
    const summaryOrder = await page.evaluate(() => {
      const sub = document
        .querySelector(".product-information-subtitle")
        .getBoundingClientRect();
      const card = document
        .querySelector(".product-summary-card")
        .getBoundingClientRect();
      const info = document
        .querySelector(".product-information")
        .getBoundingClientRect();
      return {
        subBottom: sub.bottom,
        cardTop: card.top,
        cardBottom: card.bottom,
        infoTop: info.top,
      };
    });
    assert(summaryOrder.cardTop >= summaryOrder.subBottom - 1);
    assert(summaryOrder.infoTop >= summaryOrder.cardBottom - 1);
    await expect(reader.locator("li")).toHaveCount(45);
    await expect(
      page.locator(".product-detail-copy>.product-feature-list"),
    ).toHaveCount(0);
    assert(
      !(await page
        .locator(".product-detail-copy")
        .innerText()
        .then((t) =>
          t.includes("An undated, thoughtfully designed PDF planner"),
        )),
    );
    await expect(page.getByRole("tab", { name: /Show / })).toHaveCount(5);
    const g = await geometry();
    assert(Math.abs(g.left.w - g.right.w) < 1);
    assert(Math.abs(g.left.h - g.right.h) < 1);
    assert(Math.abs(g.left.b - g.right.b) < 1);
    assert(g.right.x > g.left.x + g.left.w);
  }
  console.log(
    "✓ Both editions contain the complete six-section document, 3 barrier groups, 45 bullet points, and no old description/checklist",
  );
  await go("the-hard-thing-first");
  await reader.hover();
  const before = await geometry();
  await page.mouse.wheel(0, 380);
  await expect
    .poll(() => reader.evaluate((e) => e.scrollTop))
    .toBeGreaterThan(100);
  const after = await geometry();
  assert.equal(after.y, before.y);
  assert.equal(after.title.y, before.title.y);
  assert.equal(after.price.y, before.price.y);
  assert.equal(after.left.h, before.left.h);
  await reader.evaluate((e) =>
    e.scrollTo({ top: e.scrollHeight, behavior: "instant" }),
  );
  const bottom = await geometry();
  await page.mouse.wheel(0, 1000);
  await page.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  assert.equal((await geometry()).y, bottom.y);
  await expect(reader.getByText("Keep moving.", { exact: true })).toBeVisible();
  await reader.evaluate((e) => {
    e.scrollTo({ top: 0, behavior: "instant" });
    e.focus({ preventScroll: true });
  });
  await page.keyboard.press("PageDown");
  await expect
    .poll(() => reader.evaluate((e) => e.scrollTop))
    .toBeGreaterThan(0);
  await expect(reader).toBeFocused();
  console.log(
    "✓ Independent reading scroll, no page chaining, fixed title/action positions, and keyboard access",
  );
  await reader.evaluate((e) => e.scrollTo({ top: 0, behavior: "instant" }));
  await page.mouse.click(720, 130);
  await page.screenshot({
    path: "qa-artifacts/product-information/desktop.png",
  });
  for (const width of [1440, 1024, 853, 390, 320]) {
    await page.setViewportSize({ width, height: 1100 });
    await go("the-hard-thing-first");
    assert.equal(normalize(await reader.innerText()), expected);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    assert(await reader.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
    const g = await geometry();
    if (width > 780) {
      assert(Math.abs(g.left.h - g.right.h) < 1);
      assert(Math.abs(g.left.w - g.right.w) < 1);
    } else assert(g.right.y >= g.left.b);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await go("the-hard-thing-first");
  await reader.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: "qa-artifacts/product-information/mobile.png",
  });
  console.log(
    "✓ 50/50 desktop alignment and readable mobile layout at five widths",
  );
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await go("the-hard-thing-first");
  await expect(reader.locator("[data-quiet]")).toHaveCount(0);
  await reader.evaluate((e) => e.scrollTo({ top: 400, behavior: "instant" }));
  const scroll = await reader.evaluate((e) => e.scrollTop);
  await page
    .locator(".desktop-nav")
    .getByRole("link", { name: "Products", exact: true })
    .click();
  await page.waitForURL("**/products");
  await expect(
    page.locator(".quiet-route-snapshot .product-information-scroll"),
  ).toHaveCount(1);
  assert.equal(
    await page
      .locator(".quiet-route-snapshot .product-information-scroll")
      .evaluate((e) => e.scrollTop),
    scroll,
  );
  await expect(page.locator(".quiet-page-snapshot-content")).toHaveCount(0);
  await go("the-hard-thing-first");
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.waitForURL("**/cart");
  await expect(page.locator(".cart-item")).toHaveCount(1);
  await go("the-hard-thing-first");
  await page.emulateMedia({ reducedMotion: "reduce", media: "print" });
  const print = await reader.evaluate((e) => ({
    max: getComputedStyle(e).maxHeight,
    overflow: getComputedStyle(e).overflowY,
    h: e.clientHeight,
    s: e.scrollHeight,
  }));
  assert.equal(print.max, "none");
  assert.equal(print.overflow, "visible");
  assert(print.h >= print.s - 1);
  assert.deepEqual(errors, []);
  console.log(
    "\nPASS — complete product information, aligned gallery, retained controls, reading interaction, snapshots, responsiveness, and printing.",
  );
} finally {
  await browser.close();
}
