import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium, expect } from "@playwright/test";
import { brandOverview } from "../src/content/brand-overview.js";
const base = process.env.TEST_URL || "http://localhost:3000";
const expected = [
  brandOverview.title,
  brandOverview.lead,
  brandOverview.subtitle,
  ...brandOverview.introduction,
  ...brandOverview.sections.flatMap((s) => [
    s.title,
    ...s.paragraphs,
    ...(s.vaults || []).map(([n, d]) => `${n}: ${d}`),
    ...(s.closing ? [s.closing] : []),
  ]),
]
  .join(" ")
  .replace(/\s+/g, " ")
  .trim();
assert.equal(brandOverview.sections.length, 4);
assert.equal(
  brandOverview.sections.find((s) => s.title === "THE VAULTS").vaults.length,
  5,
);
const browser = await chromium.launch({ headless: true });
const errors = [];
fs.mkdirSync("qa-artifacts/about-scroll", { recursive: true });
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  const go = async () => {
    const r = await page.goto(base + "/about", { waitUntil: "networkidle" });
    assert.equal(r.status(), 200);
    await page.evaluate(() => document.fonts.ready);
  };
  const pane = page.getByRole("region", {
    name: "Full NFYNYTY VAULT brand overview",
    exact: true,
  });
  await go();
  assert.equal((await pane.innerText()).replace(/\s+/g, " ").trim(), expected);
  await expect(pane.locator(".brand-overview-lead")).toHaveText(
    brandOverview.lead,
  );
  await expect(pane.locator("li")).toHaveCount(5);
  await expect(page.locator(".brand-about-heading")).toContainText(
    "THE PURPOSE BEHIND THE VAULT",
  );
  await expect(page.locator(".brand-about-heading h2")).toContainText(
    "Meaningful solutions.",
  );
  const beginning = page.locator(".brand-about-beginning");
  await expect(beginning).toHaveCSS("background-color", "rgb(236, 232, 222)");
  const rule = "1px solid rgb(214, 201, 173)";
  await expect(beginning).toHaveCSS("border-top", rule);
  await expect(beginning).toHaveCSS("border-bottom", rule);
  await expect(page.locator(".brand-values")).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)",
  );
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  const aboutLayout = await page.evaluate(() => {
    const styleOf = (sel) => {
      const s = getComputedStyle(document.querySelector(sel));
      return {
        color: s.color,
        weight: s.fontWeight,
        size: s.fontSize,
      };
    };
    const topOf = (sel) =>
      document.querySelector(sel).getBoundingClientRect().top;
    return {
      gold: [
        styleOf(".brand-about-copy .eyebrow > span"),
        styleOf(".brand-about-beginning .eyebrow > span"),
        styleOf(".brand-values .eyebrow > span"),
        styleOf(".brand-overview-kicker"),
        styleOf(".brand-overview-section > h3"),
      ],
      order: [
        topOf(".brand-page-banner"),
        topOf(".brand-about-story"),
        topOf(".brand-about-beginning"),
        topOf(".brand-values"),
        topOf(".brand-resource-strip"),
      ],
      leadOrder: [
        topOf(".brand-overview-title"),
        topOf(".brand-overview-lead"),
        topOf(".brand-overview-kicker"),
      ],
    };
  });
  for (const item of aboutLayout.gold) {
    assert.equal(item.color, "rgb(181, 126, 49)");
    assert.equal(item.weight, "700");
    assert.equal(item.size, "13px");
  }
  for (let i = 1; i < aboutLayout.order.length; i++) {
    assert(aboutLayout.order[i] > aboutLayout.order[i - 1]);
  }
  for (let i = 1; i < aboutLayout.leadOrder.length; i++) {
    assert(aboutLayout.leadOrder[i] > aboutLayout.leadOrder[i - 1]);
  }
  console.log(
    "✓ Complete supplied copy, all four section headings, and all five Vault descriptions",
  );
  const frame = () =>
    page.evaluate(() => {
      const rect = (s) => {
        const r = document.querySelector(s).getBoundingClientRect();
        return {
          x: r.x,
          y: r.y,
          w: r.width,
          h: r.height,
          right: r.right,
          bottom: r.bottom,
        };
      };
      const e = document.querySelector(".brand-about-scroll"),
        c = getComputedStyle(e);
      return {
        left: rect(".brand-about-copy"),
        image: rect(".brand-about-art"),
        heading: rect(".brand-about-heading"),
        body: rect(".brand-about-scroll"),
        band: rect(".brand-about-beginning"),
        planner: rect(".brand-about-beginning-grid > :first-child"),
        next: rect(".brand-next"),
        pageY: scrollY,
        scroll: e.scrollTop,
        range: e.scrollHeight - e.clientHeight,
        overflow: c.overflowY,
        overscroll: c.overscrollBehaviorY,
        bar: c.scrollbarColor,
        barWidth: c.scrollbarWidth,
      };
    });
  await page.locator("#mission").evaluate((e) =>
    window.scrollTo({
      top: e.getBoundingClientRect().top + scrollY - 110,
      behavior: "instant",
    }),
  );
  const before = await frame();
  assert.equal(before.left.h, 480);
  assert.equal(before.image.h, 480);
  assert(Math.abs(before.left.y - before.image.y) < 1);
  assert(Math.abs(before.left.bottom - before.image.bottom) < 1);
  assert(before.image.x > before.left.x + before.left.w);
  assert.equal(before.overflow, "auto");
  assert.equal(before.overscroll, "contain");
  assert(before.bar.includes("rgb(212, 175, 55)"));
  assert.equal(before.barWidth, "thin");
  assert(before.range > 600);
  await pane.hover();
  await page.mouse.wheel(0, 330);
  await expect
    .poll(() => pane.evaluate((e) => e.scrollTop))
    .toBeGreaterThan(100);
  const after = await frame();
  assert.equal(after.pageY, before.pageY);
  assert.equal(after.heading.y, before.heading.y);
  assert.equal(after.image.y, before.image.y);
  assert.equal(after.heading.h, before.heading.h);
  await pane.evaluate((e) =>
    e.scrollTo({ top: e.scrollHeight, behavior: "instant" }),
  );
  const bottom = await frame();
  await page.mouse.wheel(0, 1200);
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  );
  assert.equal((await frame()).pageY, bottom.pageY);
  const tail = await pane
    .locator(".brand-overview-section:last-child>p:last-child")
    .boundingBox();
  const box = await pane.boundingBox();
  assert(tail.y + tail.height <= box.y + box.height + 1);
  assert(tail.y >= box.y);
  console.log(
    "✓ Equal 480px columns; wheel scrolling moves only the body; headings/image stay fixed; no page scroll chaining at the bottom",
  );
  await pane.evaluate((e) => {
    e.scrollTo({ top: 0, behavior: "instant" });
    e.focus({ preventScroll: true });
  });
  const y = await page.evaluate(() => scrollY);
  await page.keyboard.press("PageDown");
  await expect.poll(() => pane.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
  assert.equal(await page.evaluate(() => scrollY), y);
  await expect(pane).toBeFocused();
  await pane.evaluate((e) => e.scrollTo({ top: 0, behavior: "instant" }));
  await page.locator("#mission").screenshot({
    path: "qa-artifacts/about-scroll/desktop.png",
    animations: "disabled",
  });
  console.log(
    "✓ Keyboard-focusable region, Page Down support, gold thumb, and thin gray track",
  );
  const widths = [1440, 1024, 853, 768, 390, 320];
  for (const width of widths) {
    await page.setViewportSize({ width, height: width > 780 ? 1000 : 844 });
    await go();
    const f = await frame();
    assert.equal(f.left.h, 480);
    assert.equal(f.image.h, 480);
    assert.equal(
      (await pane.innerText()).replace(/\s+/g, " ").trim(),
      expected,
    );
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    assert(await pane.evaluate((e) => e.scrollWidth <= e.clientWidth + 1));
    // The rules span the viewport; the content keeps the story's gutters.
    assert.equal(f.band.x, 0);
    assert.equal(f.band.w, width);
    assert.equal(f.planner.x, f.left.x);
    assert(Math.abs(f.next.right - f.image.right) < 1);
    if (width > 780) {
      assert(Math.abs(f.left.y - f.image.y) < 1);
      assert.equal(f.next.x - f.planner.right, width > 1050 ? 100 : 40);
    } else {
      assert(f.image.y >= f.left.bottom);
      assert.equal(f.next.x, f.planner.x);
      assert.equal(f.next.y - f.planner.bottom, 35);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await go();
  await page.locator("#mission").screenshot({
    path: "qa-artifacts/about-scroll/mobile.png",
    animations: "disabled",
  });
  console.log(
    `✓ Full-width purpose band, aligned gutters and responsive stacking at ${widths.join(", ")}px`,
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await go();
  await page.locator("#mission").evaluate((e) =>
    window.scrollTo({
      top: e.getBoundingClientRect().top + scrollY - 110,
      behavior: "instant",
    }),
  );
  await expect
    .poll(() =>
      page
        .locator(".brand-about-heading h2")
        .evaluate((e) => getComputedStyle(e).opacity),
    )
    .toBe("1");
  await expect(pane.locator("[data-quiet]")).toHaveCount(0);
  await pane.evaluate((e) => e.scrollTo({ top: 370, behavior: "instant" }));
  const oldScroll = await pane.evaluate((e) => e.scrollTop);
  assert.equal(oldScroll, 370);
  await page
    .locator(".desktop-nav")
    .getByRole("link", { name: "Products", exact: true })
    .click();
  await page.waitForURL("**/products");
  await expect(
    page.locator(".quiet-route-snapshot .brand-about-scroll"),
  ).toHaveCount(1);
  assert.equal(
    await page
      .locator(".quiet-route-snapshot .brand-about-scroll")
      .evaluate((e) => e.scrollTop),
    oldScroll,
  );
  await expect(page.locator(".quiet-page-snapshot-content")).toHaveCount(0);
  console.log(
    "✓ Reader content does not fade in during inner scrolling; page-transition snapshot preserves its scroll position",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await go();
  assert.equal(
    await pane.evaluate((e) => getComputedStyle(e).scrollBehavior),
    "auto",
  );
  await page.emulateMedia({ media: "print" });
  const print = await pane.evaluate((e) => ({
    overflow: getComputedStyle(e).overflowY,
    max: getComputedStyle(e).maxHeight,
    height: e.clientHeight,
    total: e.scrollHeight,
  }));
  assert.equal(print.overflow, "visible");
  assert.equal(print.max, "none");
  assert(print.height >= print.total - 1);
  assert.deepEqual(errors, []);
  console.log(
    "\nPASS — About overview content, independent scrolling, fixed headings, aligned image, keyboard, mobile, transitions, and complete printing.",
  );
} finally {
  await browser.close();
}
