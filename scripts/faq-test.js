import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { chromium, expect } from "@playwright/test";
import {
  faqItems,
  faqTopics,
  faqMetadata,
  productFaqItems,
} from "../shared/faq-content.js";
const base = process.env.TEST_URL || "http://localhost:3000";
assert.equal(faqItems.length, 41);
assert.equal(faqTopics.length, 8);
assert.deepEqual(
  faqItems.map((q) => q.number),
  Array.from({ length: 41 }, (_, i) => i + 1),
);
assert.deepEqual(
  faqTopics.map((t) => t.count),
  [6, 5, 7, 4, 5, 5, 4, 5],
);
assert(faqItems.every((q) => q.question.endsWith("?") && q.answer.length > 30));
assert.equal(
  crypto
    .createHash("sha256")
    .update(fs.readFileSync("resources/content/NFYNYTY_VAULT_FAQ_Revised.pdf"))
    .digest("hex"),
  faqMetadata.sourceSha256,
);
console.log("✓ Revised source PDF, 41 numbered answers, and 8 topic groups");
const browser = await chromium.launch({ headless: true });
const errors = [];
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(base + "/faq", { waitUntil: "networkidle" });
  await expect(page.locator(".faq-page-answers .faq-item")).toHaveCount(41);
  assert.deepEqual(
    await page.locator(".faq-page-answers .faq-question").allTextContents(),
    faqItems.map((q) => q.question),
  );
  assert.deepEqual(
    await page.locator(".faq-page-answers .faq-answer p").allTextContents(),
    faqItems.map((q) => q.answer),
  );
  await expect(page.locator(".faq-group-heading")).toHaveCount(8);
  assert.equal(
    await page
      .locator(".faq-page-content")
      .innerText()
      .then((t) => t.includes("BEFORE PUBLISHING")),
    false,
  );
  await expect(page.getByLabel("Working preview information")).toBeVisible();
  for (const item of faqItems) {
    const row = page.locator("#" + item.id);
    const button = row.getByRole("button", {
      name: item.question,
      exact: true,
    });
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(row.getByRole("region")).toHaveText(item.answer);
    const panel = await button.getAttribute("aria-controls");
    assert.equal(await row.getByRole("region").getAttribute("id"), panel);
  }
  console.log(
    "✓ Every published question and answer matches shared copy; all 41 accessible accordions open correctly",
  );
  for (const topic of faqTopics) {
    await page.getByRole("button", { name: topic.label, exact: true }).click();
    await expect(page.locator(".faq-page-answers .faq-item")).toHaveCount(
      topic.count,
    );
    await expect(
      page.getByRole("button", { name: topic.label, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
  }
  await page
    .getByRole("button", { name: "All questions", exact: true })
    .click();
  await page.getByLabel("Search frequently asked questions").fill("medical");
  await expect(page.locator(".faq-page-answers .faq-item")).toHaveCount(1);
  await expect(page.locator(".faq-question")).toHaveText(faqItems[34].question);
  await page
    .getByLabel("Search frequently asked questions")
    .fill("no-such-answer-xx");
  await expect(
    page.getByRole("heading", { name: "No matching answer just yet." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Show all questions", exact: true })
    .click();
  await expect(page.locator(".faq-item")).toHaveCount(41);
  console.log(
    "✓ Topic counts, case-insensitive question/answer search, empty states, and filter reset",
  );
  await page.goto(base + "/faq#faq-21", { waitUntil: "networkidle" });
  await expect(page.locator("#faq-21>button")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  await expect(page.locator("#faq-21 .faq-answer")).toBeVisible();
  await page.locator("#faq-21>button").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#faq-21>button")).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await page.keyboard.press("Space");
  await expect(page.locator("#faq-21>button")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  const found = await (
    await context.request.get(base + "/api/search?q=download%20link")
  ).json();
  assert(found.faqs.some((q) => q.id === "faq-21"));
  await page.goto(base, { waitUntil: "networkidle" });
  await page.keyboard.press("Control+k");
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Search articles, quotes, products, and FAQs")
    .fill("download link");
  await dialog
    .getByRole("button", {
      name: /What should I do if my download link does not work/,
    })
    .click();
  await page.waitForURL("**/faq#faq-21");
  await expect(page.locator("#faq-21>button")).toHaveAttribute(
    "aria-expanded",
    "true",
  );
  console.log(
    "✓ Keyboard disclosure controls, direct question links, and FAQ discovery from global search",
  );
  for (const route of [
    "/products",
    "/products/the-hard-thing-first",
    "/products/the-hard-thing-first-premium",
  ]) {
    await page.goto(base + route, { waitUntil: "networkidle" });
    assert.deepEqual(
      await page
        .locator(".product-faq-content .faq-question")
        .allTextContents(),
      productFaqItems.map((q) => q.question),
    );
    assert.deepEqual(
      await page
        .locator(".product-faq-content .faq-answer p")
        .allTextContents(),
      productFaqItems.map((q) => q.answer),
    );
    await expect(
      page.getByRole("link", { name: "View all 41 questions", exact: false }),
    ).toBeVisible();
  }
  console.log(
    "✓ Product listing and both editions use the same revised FAQ, without stale duplicate answers",
  );
  const response = await context.request.get(base + "/faq");
  const html = await response.text();
  const match = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
  );
  assert(match);
  const schema = JSON.parse(match[1]);
  assert.equal(schema["@type"], "FAQPage");
  assert.equal(schema.mainEntity.length, 41);
  assert.deepEqual(
    schema.mainEntity.map((q) => q.name),
    faqItems.map((q) => q.question),
  );
  assert.deepEqual(
    schema.mainEntity.map((q) => q.acceptedAnswer.text),
    faqItems.map((q) => q.answer),
  );
  console.log(
    "✓ FAQPage structured data stays synchronized with all 41 visible answers",
  );
  fs.mkdirSync("qa-artifacts/faq", { recursive: true });
  for (const width of [1440, 853, 390, 320]) {
    await page.setViewportSize({ width, height: width > 780 ? 1000 : 844 });
    await page.goto(base + "/faq", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      width + "px overflow",
    );
    await page
      .getByRole("button", { name: "Results & expectations", exact: true })
      .click();
    await page
      .getByRole("button", { name: faqItems[34].question, exact: true })
      .click();
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await page.screenshot({
      path: `qa-artifacts/faq/revised-${width}.png`,
      fullPage: false,
      animations: "disabled",
    });
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(base + "/faq", { waitUntil: "networkidle" });
  await page.locator("#faq-01>button").click();
  await page.screenshot({
    path: "qa-artifacts/faq/revised-desktop.png",
    animations: "disabled",
  });
  await page.emulateMedia({ media: "print" });
  assert.equal(
    await page
      .locator(".faq-answer")
      .evaluateAll(
        (es) => es.filter((e) => getComputedStyle(e).display === "none").length,
      ),
    0,
  );
  assert.deepEqual(errors, []);
  console.log(
    "\nPASS — revised FAQ content, navigation, search, products, structured data, mobile layouts, keyboard access, and printing.",
  );
} finally {
  await browser.close();
}
