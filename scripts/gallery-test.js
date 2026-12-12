import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { productMedia } from "../src/content/product-media.js";
const base = process.env.TEST_URL || "http://localhost:3000";
const b = await chromium.launch({ headless: true });
const errors = [];
const geometry = (p) =>
  p.evaluate(() => {
    const box = (s) => {
      const r = document.querySelector(s).getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom };
    };
    return {
      left: box(".product-gallery-commerce"),
      right: box(".product-detail-copy"),
      main: box(".product-media-main"),
    };
  });
const equal = (g) => {
  assert(Math.abs(g.left.w - g.right.w) < 1);
  assert(Math.abs(g.left.h - g.right.h) < 1);
  assert(Math.abs(g.left.b - g.right.b) < 1);
  assert(g.right.x > g.left.x + g.left.w);
};
try {
  const c = await b.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const p = await c.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  for (const [tier, slug] of [
    ["Standard", "the-hard-thing-first"],
    ["Premium", "the-hard-thing-first-premium"],
  ]) {
    await p.goto(base + "/products/" + slug, { waitUntil: "networkidle" });
    await p.evaluate(() => document.fonts.ready);
    equal(await geometry(p));
    await expect(p.locator(".product-detail-copy")).toHaveCount(1);
    await expect(p.getByRole("tab")).toHaveCount(5);
    await expect(p.locator(".tier-selector")).toHaveCount(0);
    const height = (await geometry(p)).main.h;
    for (const item of productMedia(tier).filter((x) => x.type === "image")) {
      await p
        .getByRole("tab", { name: "Show " + item.title, exact: true })
        .click();
      await expect(p.locator(".product-media-main")).toHaveAttribute(
        "data-media-id",
        item.id,
      );
      await expect
        .poll(() =>
          p
            .locator(".product-main-image")
            .evaluate((e) => e.complete && e.naturalWidth > 0),
        )
        .toBe(true);
      assert.equal((await geometry(p)).main.h, height);
    }
    await p.getByRole("button", { name: /Enlarge/ }).click();
    await expect(p.getByRole("dialog")).toBeVisible();
    await p.keyboard.press("Escape");
    await expect(p.getByRole("dialog")).toHaveCount(0);
    const tabs = p.getByRole("tab");
    await tabs.first().hover();
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await tabs.first().focus();
    await p.keyboard.press("ArrowRight");
    await expect(tabs.nth(1)).toBeFocused();
    await p.keyboard.press("End");
    await expect(tabs.last()).toBeFocused();
    const video = p.locator("video");
    await expect
      .poll(() => video.evaluate((v) => v.readyState))
      .toBeGreaterThan(0);
    assert(await video.evaluate((v) => v.paused));
    assert.equal(await video.evaluate((v) => v.duration), 16);
    await p
      .getByRole("button", { name: "Play sample video preview", exact: true })
      .click();
    await expect
      .poll(() => video.evaluate((v) => v.currentTime))
      .toBeGreaterThan(0.2);
    await video.evaluate((v) => {
      v.currentTime = 8;
    });
    await expect
      .poll(() => video.evaluate((v) => v.readyState))
      .toBeGreaterThanOrEqual(2);
    const old = await video.elementHandle();
    await tabs.first().hover();
    await expect(p.locator(".product-media-main")).toHaveAttribute(
      "data-media-id",
      "video",
    );
    await tabs.first().click();
    assert(await old.evaluate((v) => v.paused));
    await p
      .getByRole("button", { name: "Take a look inside", exact: true })
      .click();
    await expect(p.getByRole("dialog")).toBeVisible();
    assert(!/Standard|Premium/.test(await p.getByRole("dialog").innerText()));
    await p.getByRole("button", { name: "Close dialog", exact: true }).click();
  }
  console.log(
    "✓ Both galleries: five previews, equal columns, HD images, zoom, hover, keyboard controls, playable video, and neutral labels",
  );
  for (const edition of ["standard", "premium"]) {
    const r = await c.request.get(
      base + `/media/planner/${edition}-sample-preview.mp4`,
      { headers: { Range: "bytes=0-1023" } },
    );
    assert.equal(r.status(), 206);
    assert.equal((await r.body()).length, 1024);
  }
  for (const width of [1440, 1024, 853, 390, 320]) {
    await p.setViewportSize({ width, height: 1000 });
    for (const slug of [
      "the-hard-thing-first",
      "the-hard-thing-first-premium",
    ]) {
      await p.goto(base + "/products/" + slug, { waitUntil: "networkidle" });
      const g = await geometry(p);
      if (width > 780) equal(g);
      else assert(g.right.y >= g.left.b);
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      );
    }
  }
  const mobile = await b.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const m = await mobile.newPage();
  await m.goto(base + "/products/the-hard-thing-first", {
    waitUntil: "networkidle",
  });
  await m
    .getByRole("tab", { name: "Show Daily planning sample", exact: true })
    .tap();
  await expect(m.locator(".product-media-main")).toHaveAttribute(
    "data-media-id",
    "daily",
  );
  await m
    .getByRole("tab", { name: "Show Sample video preview", exact: true })
    .tap();
  await m
    .getByRole("button", { name: "Play sample video preview", exact: true })
    .tap();
  await expect
    .poll(() => m.locator("video").evaluate((v) => v.currentTime))
    .toBeGreaterThan(0.1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS — gallery playback, streaming, layout, keyboard, and mobile touch checks.",
  );
} finally {
  await b.close();
}
