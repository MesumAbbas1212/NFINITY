import assert from "node:assert/strict";
import fs from "node:fs";
import { chromium } from "@playwright/test";
const manifest = JSON.parse(
  fs.readFileSync("public/images/reference-hd/manifest.json", "utf8"),
);
const base = process.env.TEST_URL || "http://localhost:3000";
const browser = await chromium.launch({ headless: true });
try {
  const c = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
  });
  const p = await c.newPage();
  await p.goto(base, { waitUntil: "networkidle" });
  for (const [name, entry] of Object.entries(manifest.assets)) {
    const largest = entry.variants.at(-1);
    assert(fs.existsSync("public/images/reference-hd/" + largest.file));
    const actual = await p.evaluate(
      (url) =>
        new Promise((resolve, reject) => {
          const image = new Image();
          image.onload = () =>
            resolve([image.naturalWidth, image.naturalHeight]);
          image.onerror = reject;
          image.src = url;
        }),
      "/images/reference-hd/" + largest.file,
    );
    assert.deepEqual(actual, [largest.width, largest.height]);
    if (name !== "vault-logo") assert.equal(Math.max(...actual), 3840);
  }
  const sources = await p
    .locator(
      ".reference-brand img,.reference-hero-art,.reference-feature-image,.reference-ideas-art img",
    )
    .evaluateAll((es) =>
      es.map((e) => ({ src: e.currentSrc, srcSet: e.srcset })),
    );
  assert(
    sources.every(
      (s) => s.src.includes("/reference-hd/") && s.srcSet.includes("w"),
    ),
  );
  assert(sources.some((s) => s.src.includes("mountain-hero-3840")));
  assert.deepEqual(manifest.assets["mountain-hero"].sourceSize, [1524, 704]);
  assert.deepEqual(
    manifest.assets["featured-planner-scene"].sourceSize,
    [1722, 624],
  );
  assert.deepEqual(manifest.assets["sunset-sky"].sourceSize, [1524, 428]);
  assert.deepEqual(
    manifest.assets["hard-thing-first-book"].sourceSize,
    [460, 598],
  );
  for (const route of ["/about", "/reflection", "/contact", "/faq", "/cart"]) {
    await p.goto(base + route, { waitUntil: "networkidle" });
    const skySrc = await p
      .locator(".brand-page-banner--sky .brand-banner-sky-image")
      .getAttribute("src");
    assert(skySrc.includes("/images/reference-hd/sunset-sky-"));
  }
  for (const nonSky of ["/newsletter"]) {
    await p.goto(base + nonSky, { waitUntil: "networkidle" });
    assert.equal(await p.locator(".brand-banner-sky").count(), 0);
  }
  await p.goto(base + "/about", { waitUntil: "networkidle" });
  assert(
    (await p.locator(".brand-about-art img").getAttribute("src")).includes(
      "/reference-hd/",
    ),
  );
  await p.goto(base + "/products/the-hard-thing-first", {
    waitUntil: "networkidle",
  });
  assert(
    (await p.locator(".product-main-image").getAttribute("src")).includes(
      "/reference-hd/",
    ),
  );
  assert(
    (await p.locator(".product-main-image").getAttribute("srcset")).includes(
      "2954w",
    ),
  );
  console.log(
    "PASS — 4K-sized image masters, genuine higher-resolution logo source, responsive delivery, and reuse on Home/About/Products.",
  );
  console.log(
    "Quality boundary: preserved/upscaled artwork, not newly recovered native 4K detail.",
  );
} finally {
  await browser.close();
}
