import assert from "node:assert/strict";
import fs from "node:fs";
import postcss from "postcss";
import { chromium, expect } from "@playwright/test";
const base = process.env.TEST_URL || "http://localhost:3000";
for (const file of [
  "src/styles.css",
  "src/motion/quiet-reveal.css",
  "src/theme/reference.css",
  "src/theme/product-gallery.css",
  "src/theme/product-information.css",
  "src/theme/cart.css",
]) {
  const css = postcss.parse(fs.readFileSync(file, "utf8"));
  css.walkDecls((d) => {
    if (!/^(animation|transition)$/.test(d.prop) || d.value === "none") return;
    let node = d.parent,
      allowed = false;
    while (node) {
      if (
        node.type === "atrule" &&
        node.name === "media" &&
        node.params.includes("prefers-reduced-motion: no-preference")
      )
        allowed = true;
      node = node.parent;
    }
    assert(allowed, `${file}: preference guard required for ${d.toString()}`);
    if (d.prop === "transition")
      assert(
        !/\b(all|width|height|top|left|right|bottom|margin|padding|border|box-shadow|background|color)\b/.test(
          d.value,
        ),
        d.value,
      );
  });
  css.walkAtRules("keyframes", (r) =>
    r.walkDecls((d) =>
      assert(["opacity", "transform", "filter"].includes(d.prop), d.toString()),
    ),
  );
}
console.log(
  "✓ Motion is preference-gated and uses only transform, opacity, and filter",
);
const b = await chromium.launch({ headless: true });
const errors = [];
const bind = (p) => p.on("pageerror", (e) => errors.push(e.message));
try {
  const c = await b.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "no-preference",
  });
  const p = await c.newPage();
  bind(p);
  let homeRequests = 0;
  p.on("request", (r) => {
    if (new URL(r.url()).pathname === "/api/home") homeRequests++;
  });
  await p.goto(base, { waitUntil: "networkidle" });
  const intro = await p.locator(".hero-copy>[data-quiet]").evaluateAll((es) =>
    es.map((e) => ({
      delay: +e.dataset.quietDelay,
      duration: getComputedStyle(e).transitionDuration,
      ease: getComputedStyle(e).transitionTimingFunction,
    })),
  );
  assert(intro.length >= 5);
  assert.deepEqual(
    intro.slice(0, 5).map((x) => x.delay),
    [0, 150, 300, 450, 600],
  );
  assert(
    intro.every(
      (x) =>
        x.duration.includes("1.4s") &&
        x.ease.includes("cubic-bezier(0.25, 1, 0.5, 1)"),
    ),
  );
  const hero = p.locator(".reference-hero-art");
  assert.equal(
    await hero.evaluate((e) => getComputedStyle(e).transitionDuration),
    "1.8s, 1.8s, 1.8s",
  );
  const feature = p.locator(".reference-feature-image");
  await expect(feature).toHaveAttribute("data-quiet-state", "ready");
  const before = await feature.evaluate((e) => ({
    size: [e.offsetWidth, e.offsetHeight, e.offsetTop],
    opacity: getComputedStyle(e).opacity,
    scale: new DOMMatrix(getComputedStyle(e).transform).a,
    filter: getComputedStyle(e).filter,
  }));
  assert.equal(before.opacity, "0");
  assert.equal(before.scale, 1.03);
  assert.equal(before.filter, "blur(2px)");
  await feature.evaluate((e) =>
    e.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  await expect
    .poll(() => feature.evaluate((e) => getComputedStyle(e).opacity))
    .toBe("1");
  assert.deepEqual(
    await feature.evaluate((e) => [e.offsetWidth, e.offsetHeight, e.offsetTop]),
    before.size,
  );
  assert.equal(
    await feature.evaluate(
      (e) => new DOMMatrix(getComputedStyle(e).transform).a,
    ),
    1,
  );
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await feature.evaluate((e) =>
    e.scrollIntoView({ block: "center", behavior: "instant" }),
  );
  assert.equal(await feature.evaluate((e) => e.getAnimations().length), 0);
  console.log(
    "✓ Cinematic 1.8s scene entrances, 1.4s typography, 150ms staggering, fixed layout geometry, and reveal-once behavior",
  );
  await p.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const cta = p.locator(".hero-ctas>.reference-button");
  await cta.hover();
  await expect
    .poll(() =>
      cta
        .locator("svg")
        .evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).e),
    )
    .toBe(5);
  assert.equal(
    await cta.evaluate(
      (e) => getComputedStyle(e, "::before").transitionDuration,
    ),
    "0.5s",
  );
  await p
    .locator(".desktop-nav")
    .getByRole("link", { name: "Products", exact: true })
    .click();
  await p.waitForURL("**/products");
  await expect(p.locator("[data-quiet-current]")).toHaveAttribute(
    "data-quiet-route",
    "/products",
  );
  assert.equal(
    await p
      .locator("[data-quiet-current]")
      .evaluate((e) => getComputedStyle(e).animationDuration),
    "0.6s",
  );
  await expect(p.locator(".quiet-page-snapshot-content")).toHaveCount(1);
  assert(await p.locator(".quiet-route-snapshot").evaluate((e) => e.inert));
  await expect(p.locator(".quiet-route-snapshot [id]")).toHaveCount(0);
  await expect(
    p.locator(".quiet-route-snapshot").getByRole("heading"),
  ).toHaveCount(0);
  await expect(p.locator(".quiet-page-snapshot-content")).toHaveCount(0);
  assert.equal(homeRequests, 1);
  await p
    .locator(".desktop-nav")
    .getByRole("link", { name: "About", exact: true })
    .click();
  await p.waitForURL("**/about");
  await p
    .locator(".desktop-nav")
    .getByRole("link", { name: "FAQ", exact: true })
    .click();
  await p.waitForURL("**/faq");
  await expect(p.locator(".quiet-page-snapshot-content")).toHaveCount(0);
  await p.goBack();
  await p.waitForURL("**/about");
  await expect(p.locator(".quiet-page-snapshot-content")).toHaveCount(0);
  console.log(
    "✓ Gold CTA fill and 5px arrow, 600ms route cross-fades, inert snapshots, interrupted navigation, and Back",
  );
  await p.goto(base + "/knowledge", { waitUntil: "networkidle" });
  await p.evaluate(
    () => (window.__marker = document.querySelector("[data-quiet-current]")),
  );
  await p
    .locator(".filter-tabs")
    .getByRole("button", { name: "Focus", exact: true })
    .click();
  await p.waitForURL(/category=Focus/);
  await p.waitForLoadState("networkidle");
  assert(
    await p.evaluate(
      () => window.__marker === document.querySelector("[data-quiet-current]"),
    ),
  );
  await expect(p.locator(".quiet-page-snapshot-content")).toHaveCount(0);
  const article = p.locator(".article-card").first();
  await article.locator("h3 a").focus();
  await expect
    .poll(() =>
      article.evaluate((e) =>
        e.isConnected ? getComputedStyle(e).opacity : null,
      ),
    )
    .toBe("1");
  await p.getByRole("button", { name: "Sign in", exact: true }).click();
  const dialog = p.getByRole("dialog");
  await expect(dialog).toBeVisible();
  assert(await dialog.evaluate((e) => !e.closest("main")));
  await p.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await expect(p.locator("[data-quiet]")).toHaveCount(0);
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
  assert.equal(
    await p.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
    "auto",
  );
  console.log(
    "✓ Immediate filters and keyboard focus, portaled dialogs, and live reduced-motion cancellation",
  );
  for (const mode of ["reduce", "no-observer"]) {
    const context = await b.newContext({
      reducedMotion: mode === "reduce" ? "reduce" : "no-preference",
    });
    if (mode === "no-observer")
      await context.addInitScript(() => {
        window.IntersectionObserver = undefined;
      });
    const page = await context.newPage();
    bind(page);
    await page.goto(base, { waitUntil: "networkidle" });
    await expect(page.locator("[data-quiet-state=ready]")).toHaveCount(0);
    assert.equal(
      await page
        .locator(".hero-copy h1")
        .evaluate((e) => getComputedStyle(e).opacity),
      "1",
    );
    await context.close();
  }
  const mobile = await b.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    reducedMotion: "no-preference",
  });
  const mp = await mobile.newPage();
  bind(mp);
  await mp.goto(base, { waitUntil: "networkidle" });
  assert(await mp.evaluate(() => document.documentElement.scrollWidth <= 390));
  assert.equal(
    await mp
      .locator(".reference-hero-art")
      .evaluate((e) =>
        getComputedStyle(e).getPropertyValue("--quiet-image-blur").trim(),
      ),
    "1px",
  );
  await mp.getByRole("button", { name: "Open navigation" }).click();
  await mp
    .locator(".mobile-nav")
    .getByRole("link", { name: "Contact", exact: false })
    .click();
  await mp.waitForURL("**/contact");
  await expect(mp.locator(".quiet-page-snapshot-content")).toHaveCount(0);
  for (const route of ["/about", "/reflection", "/contact", "/faq"]) {
    await mp.goto(base + route, { waitUntil: "networkidle" });
    const anims = await mp
      .locator(
        ".brand-banner-sky-image,.brand-banner-sky-clouds,.brand-banner-sun-flare",
      )
      .evaluateAll((es) =>
        es.map((e) => ({
          name: getComputedStyle(e).animationName,
          iter: getComputedStyle(e).animationIterationCount,
        })),
      );
    assert.equal(anims.length, 3);
    assert(anims.every((a) => a.name !== "none" && a.iter === "infinite"));
  }
  await mp.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await mp
      .locator(".brand-banner-sky-image")
      .evaluate((e) => getComputedStyle(e).animationName),
    "none",
  );
  await p.emulateMedia({ reducedMotion: "no-preference", media: "print" });
  await p.goto(base, { waitUntil: "networkidle" });
  assert.equal(
    await p
      .locator("[data-quiet]")
      .evaluateAll(
        (es) => es.filter((e) => getComputedStyle(e).opacity !== "1").length,
      ),
    0,
  );
  console.log(
    "✓ Reduced-motion first visit, missing-observer fallback, mobile cinematic motion, and printing",
  );
  assert.deepEqual(errors, []);
  console.log(
    "\nPASS — cinematic reference motion, accessibility, and lifecycle checks.",
  );
} finally {
  await b.close();
}
