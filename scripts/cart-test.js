import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { chromium, expect } from "@playwright/test";

const base = process.env.TEST_URL || "http://localhost:3000";
const out = path.resolve("qa-artifacts/cart");
fs.mkdirSync(out, { recursive: true });
const errors = [];
const prefix = "cart-" + Date.now();
const browser = await chromium.launch({ headless: true });

class Client {
  constructor() {
    this.cookies = new Map();
  }
  async req(method, url, body, expected = [200, 201]) {
    const headers = { "X-Vault-Request": "1" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (this.cookies.size)
      headers.Cookie = [...this.cookies]
        .map(([k, v]) => `${k}=${v}`)
        .join("; ");
    const res = await fetch(base + url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    for (const c of res.headers.getSetCookie?.() || []) {
      const [pair] = c.split(";");
      const idx = pair.indexOf("=");
      this.cookies.set(pair.slice(0, idx), pair.slice(idx + 1));
    }
    const data = await res.json();
    assert(
      expected.includes(res.status),
      `${method} ${url} -> ${res.status}: ${JSON.stringify(data)}`,
    );
    return data;
  }
}

try {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => {
    if (["warning", "error"].includes(message.type()))
      errors.push(message.text());
  });

  await page.goto(base + "/products", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator(".tier-selector")).toHaveCount(0);
  await expect(page.locator(".product-purchase-box")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Add to cart", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Buy now/i })).toHaveCount(0);
  const text = await page.locator(".product-detail").innerText();
  assert(!/Standard|Premium|\$12|PKR\s*3,390/.test(text));

  const eyebrowStyle = await page
    .locator(".product-detail-copy>.eyebrow")
    .evaluate((el) => {
      const s = getComputedStyle(el);
      return { weight: s.fontWeight, size: s.fontSize, color: s.color };
    });
  assert.equal(eyebrowStyle.weight, "700");
  assert.equal(eyebrowStyle.size, "13px");
  assert.equal(eyebrowStyle.color, "rgb(181, 126, 49)");

  const headings = await page
    .locator(".product-information-scroll h3,.product-information-scroll h4")
    .evaluateAll((els) =>
      els.map((el) => {
        const s = getComputedStyle(el);
        return {
          tag: el.tagName,
          weight: s.fontWeight,
          size: s.fontSize,
          color: s.color,
        };
      }),
    );
  assert.equal(headings.length, 9);
  for (const h of headings) {
    assert.equal(h.weight, "700");
    assert.equal(h.size, "13px");
    assert.equal(h.color, "rgb(181, 126, 49)");
  }

  // Click Add to cart -> transitions to Step 1 on /cart with animated sunset sky banner
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.waitForURL("**/cart");
  await expect(
    page.locator(".brand-page-banner--sky .brand-banner-sky-image"),
  ).toHaveCount(1);
  await expect(page.locator(".cart-secure-pill")).toContainText(
    "SECURE CHECKOUT",
  );
  await expect(
    page.getByRole("link", { name: /Back to Product/i }),
  ).toBeVisible();
  await expect(page.getByTestId("cart-step-1")).toBeVisible();
  await expect(page.locator(".cart-item")).toHaveCount(1);
  await expect(page.locator(".cart-count")).toHaveText("1");
  await expect(page.locator(".cart-digital-badge")).toHaveText(
    "DIGITAL PRODUCT",
  );
  await expect(page.locator(".cart-benefit-strip")).toContainText(
    "Instant Download",
  );
  await expect(page.locator(".cart-benefit-strip")).toContainText(
    "Lifetime Access",
  );
  await expect(page.locator(".cart-benefit-strip")).toContainText(
    "Secure Payment",
  );

  // The $21–$55 range opens at $38; the $6 discount applies only at the $21 minimum.
  const priceValue = page.getByTestId("chosen-price-value");
  const slider = page.getByRole("slider", { name: "You Choose the Price" });
  const steps = page.locator(".cart-slider-step");
  const offer = page.locator(".cart-special-banner");
  const discountRow = page.locator(".cart-summary-row--discount");
  const priceLayout = () =>
    page
      .locator(
        ".cart-price-chooser, .cart-special-banner, .cart-summary-row--discount, .cart-summary-total",
      )
      .evaluateAll((elements) =>
        elements.map((el) => [el.offsetTop, el.offsetHeight]),
      );
  const expectReveal = async (element, opacity) => {
    await expect
      .poll(async () => {
        const actual = await element.evaluate((el) =>
          Number(getComputedStyle(el).opacity),
        );
        return Math.abs(actual - opacity);
      })
      .toBeLessThan(0.002);
    assert.equal(
      await element.getAttribute("aria-hidden"),
      opacity === 0 ? "true" : null,
    );
  };
  const expectPrice = async (
    value,
    color,
    opacity = 0,
    minus = color,
    plus = color,
  ) => {
    await expect(slider).toHaveValue(String(value));
    await expect(priceValue).toHaveText(`$${value}`);
    await expect(priceValue).toHaveCSS("color", color);
    await expect(steps.first()).toHaveCSS("color", minus);
    await expect(steps.last()).toHaveCSS("color", plus);
    const track = await slider.evaluate(
      (el) => getComputedStyle(el).backgroundImage,
    );
    assert(
      track.includes(color),
      `Unexpected track fill at $${value}: ${track}`,
    );
    await Promise.all([
      expectReveal(offer, opacity),
      expectReveal(discountRow, opacity),
    ]);
    await expect(page.locator(".cart-summary-total")).toHaveCSS("opacity", "1");
    await expect(page.getByTestId("step1-total-usd")).toHaveCSS("opacity", "1");
  };
  const neutral = "rgb(255, 255, 255)";
  await expect(slider).toHaveAttribute("min", "21");
  await expect(slider).toHaveAttribute("max", "55");
  await expect(offer).toContainText("−$6.00");
  await expect(discountRow.locator("strong")).toHaveText("−$6.00");
  await expect(page.locator(".cart-chosen-price")).toHaveAttribute(
    "aria-live",
    "polite",
  );
  await expectPrice(38, neutral);
  await expect(page.getByTestId("slider-savings-box")).toContainText(
    "Save $17",
  );
  await expect(page.getByTestId("slider-savings-box")).toContainText(
    "(31% OFF)",
  );
  await expect(page.getByTestId("total-savings-pill")).toContainText(
    "Total Savings: $17",
  );
  await expect(page.getByTestId("step1-total-usd")).toHaveText("$38.00");
  await page.reload({ waitUntil: "networkidle" });
  await expectPrice(38, neutral);

  // Four $1 decrements from $38 to $34 must produce four ascending ticks.
  const decrease = page.getByRole("button", { name: "Decrease chosen price" });
  const increase = page.getByRole("button", { name: "Increase chosen price" });
  await decrease.click();
  const tint37 = "rgb(240, 249, 244)";
  await expectPrice(37, tint37, 1 / 17, tint37, neutral);
  const tick37 = await page.evaluate(() => window.__nfynytyLastTick);
  assert.equal(tick37.price, 37);
  assert.equal(tick37.count, 1);
  assert.equal(tick37.frequency, 611.76);

  for (let i = 0; i < 3; i++) await decrease.click();
  const tint34 = "rgb(195, 232, 212)";
  await expectPrice(34, tint34, 4 / 17, tint34, neutral);
  await expect(page.getByTestId("step1-total-usd")).toHaveText("$34.00");
  const tick34 = await page.evaluate(() => window.__nfynytyLastTick);
  assert.equal(tick34.price, 34);
  assert.equal(tick34.count, 4);
  assert.equal(tick34.frequency, 647.06);

  for (let i = 0; i < 4; i++) await increase.click();
  await expectPrice(38, neutral);
  const tick38 = await page.evaluate(() => window.__nfynytyLastTick);
  assert.equal(tick38.count, 8);
  assert.equal(tick38.frequency, 600);

  await slider.fill("25");
  const tint25 = "rgb(60, 181, 116)";
  await expectPrice(25, tint25, 13 / 17, tint25, neutral);
  await expect(page.getByTestId("slider-savings-box")).toContainText(
    "Save $30",
  );
  await expect(page.getByTestId("slider-savings-box")).toContainText(
    "(55% OFF)",
  );
  await expect(page.getByTestId("total-savings-pill")).toContainText(
    "Total Savings: $30",
  );
  await expect(page.getByTestId("step1-total-usd")).toHaveText("$25.00");
  const tick25 = await page.evaluate(() => window.__nfynytyLastTick);
  assert.equal(tick25.price, 25);
  assert.equal(tick25.count, 9);
  assert.equal(tick25.frequency, 752.94);
  assert(
    tick25.frequency > tick34.frequency,
    "Pitch must scale upward as price decreases",
  );

  // The offer fades in; the $6 discount lands only at the fully revealed minimum.
  for (const [value, color, opacity] of [
    [21, "rgb(0, 158, 73)", 1],
    [22, "rgb(15, 164, 84)", 16 / 17],
    [38, neutral, 0],
    [45, "rgb(247, 162, 165)", 0],
    [54, "rgb(236, 41, 49)", 0],
    [55, "rgb(235, 28, 36)", 0],
  ]) {
    await slider.fill(String(value));
    await expectPrice(
      value,
      color,
      opacity,
      value < 38 ? color : neutral,
      value > 38 ? color : neutral,
    );
    if (value === 21 || value === 55) {
      const inactiveSign = value === 21 ? steps.last() : steps.first();
      await inactiveSign.hover();
      await expect(inactiveSign).toHaveCSS("color", neutral);
    }
    assert.equal(await steps.first().isDisabled(), value === 21);
    assert.equal(await steps.last().isDisabled(), value === 55);
    await expect(page.getByTestId("step1-total-usd")).toHaveText(
      `$${value === 21 ? value - 6 : value}.00`,
    );
  }

  // The $6 discount applies only once the offer is fully revealed at $21.
  await slider.fill("21");
  await expect(page.getByTestId("total-savings-pill")).toContainText(
    "Total Savings: $40",
  );
  await expect(page.getByTestId("step1-total-usd")).toHaveText("$15.00");

  // Reloading keeps the item but resets the price to the midpoint.
  await slider.fill("25");
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator(".cart-item")).toHaveCount(1);
  await expectPrice(38, neutral);
  await expect(page.locator(".cart-range-wrap")).toHaveCSS(
    "--slider-pct",
    "50%",
  );

  // Adding the same item again must not duplicate it. Choose $25 for checkout.
  await page.goto(base + "/products/the-hard-thing-first", {
    waitUntil: "networkidle",
  });
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.waitForURL("**/cart");
  await expect(page.locator(".cart-item")).toHaveCount(1);
  await slider.fill("25");
  await expectPrice(25, tint25, 13 / 17, tint25, neutral);
  await page.screenshot({
    path: path.join(out, "cart-step1-desktop.png"),
    fullPage: true,
  });
  console.log(
    "✓ Animated sky /cart banner, Step 1 slider math, price tints, and Web Audio API pitch-scaling verified",
  );

  // Server-authoritative quote & checkout validation
  const guest = new Client();
  await guest.req("POST", "/api/cart/quote", { productIds: [1, 1] }, [400]);
  const quote = await guest.req("POST", "/api/cart/quote", {
    productIds: [1, 999999],
  });
  assert.equal(quote.products.length, 1);
  assert.deepEqual(quote.unavailableIds, [999999]);
  assert.equal(quote.totals.USD, 1200);
  await guest.req(
    "POST",
    "/api/cart/checkout",
    {
      productIds: [1],
      currency: "USD",
      method: "payoneer",
      chosenPriceUsd: 25,
      idempotencyKey: crypto.randomUUID(),
    },
    [401],
  );

  // Proceed to Step 2: Choose Your Payment Method
  await page.getByRole("button", { name: /PROCEED TO CHECKOUT/i }).click();
  await expect(page.getByTestId("cart-step-2")).toBeVisible();
  await expect(page.locator(".cart-step2-kicker")).toHaveText("STEP 2 OF 2");
  await expect(
    page.locator(".cart-step2-totals .is-discount strong"),
  ).toHaveText("−$6.00");
  await expect(
    page.getByRole("heading", { name: "Choose Your Payment Method" }),
  ).toBeVisible();
  await expect(page.getByTestId("step2-total-usd")).toHaveText("$25.00");
  const tabs = page.getByRole("tab");
  const cards = page.locator(".cart-provider-card");
  const selectedMethod = cards.locator("input:checked");
  await expect(tabs).toHaveCount(3);
  await expect(cards).toHaveCount(3);
  await expect(cards.locator(".cart-provider-text strong")).toHaveText([
    "Payoneer",
    "USDT",
    "Bank Transfer",
  ]);
  await expect(selectedMethod).toHaveValue("payoneer");
  await expect(cards.nth(1).locator("small")).toHaveText(
    "Fast. Secure. Global.",
  );
  const coins = cards.nth(1).locator(".cart-coin");
  await expect(coins).toHaveText(["₿", "Ξ", "₮"]);
  for (const coin of await coins.all()) await expect(coin).toBeVisible();
  await expect(page.locator(".cart-need-help")).toContainText("Contact us");
  await page.screenshot({
    path: path.join(out, "cart-step2-desktop.png"),
    fullPage: true,
  });

  // Back to Cart returns smoothly to Step 1, then Proceed returns to Step 2
  await page.locator(".cart-back-to-cart").click();
  await expect(page.getByTestId("cart-step-1")).toBeVisible();
  await page.getByRole("button", { name: /PROCEED TO CHECKOUT/i }).click();
  await expect(page.getByTestId("cart-step-2")).toBeVisible();

  // Signed-out Pay Now opens AuthModal right over Step 2 and preserves chosen price & step
  await page.getByRole("button", { name: /Pay Now/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("button", { name: "Create an account", exact: true })
    .click();
  await page.getByLabel("Your name", { exact: true }).fill("Cart Member");
  await page
    .getByLabel("Email address", { exact: true })
    .fill(`${prefix}@example.test`);
  await page
    .getByLabel("Password", { exact: true })
    .fill("SafeMemberPass!2026");
  await page.getByRole("button", { name: "Create my free account" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByTestId("cart-step-2")).toBeVisible();
  await expect(page.getByTestId("step2-total-usd")).toHaveText("$25.00");

  // Each tab should select its matching provider without changing the USD total.
  for (const [index, name, method] of [
    [1, "Crypto", "crypto"],
    [2, "Bank", "bank"],
    [0, "International", "payoneer"],
  ]) {
    const tab = tabs.nth(index);
    await expect(tab).toHaveAccessibleName(name);
    await tab.click();
    await expect(tab).toHaveAttribute("aria-selected", "true");
    await expect(selectedMethod).toHaveValue(method);
    await expect(page.getByTestId("step2-total-usd")).toHaveText("$25.00");
    await expect(page.locator(".cart-step2-summary-card")).not.toContainText(
      "PKR",
    );
  }

  await page.getByRole("button", { name: /Pay Now/i }).click();
  await page.waitForURL("**/orders/NV-*");
  await expect(page.locator(".order-receipt")).toContainText("$25");
  await expect(page.locator(".order-receipt")).toContainText(
    "Method: Payoneer",
  );

  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("link", { name: "Download planner", exact: true })
    .click();
  const download = await downloadPromise;
  const pdfPath = path.join(out, "cart-planner.pdf");
  await download.saveAs(pdfPath);
  assert.equal(
    fs.readFileSync(pdfPath).subarray(0, 4).toString(),
    "%PDF",
    "Cart checkout download must be a valid PDF",
  );
  await page.goto(base + "/cart", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: "Your cart is quiet right now." }),
  ).toBeVisible();
  console.log(
    "✓ Two-step checkout, category tabs, Payoneer order ($25 net), real PDF delivery, and post-purchase cart clear verified",
  );

  // Direct API idempotency, slider bounds validation, and method coverage (payoneer, bank, crypto)
  const member = new Client();
  await member.req("POST", "/api/auth/register", {
    name: "API Cart Buyer",
    email: `${prefix}-api@example.test`,
    password: "SafeMemberPass!2026",
  });
  // Removed local-wallet methods must be rejected by the schema, even with PKR.
  for (const method of ["easypaisa", "jazzcash"]) {
    for (const currency of ["USD", "PKR"]) {
      await member.req(
        "POST",
        "/api/cart/checkout",
        {
          productIds: [1],
          currency,
          method,
          chosenPriceUsd: 35,
          idempotencyKey: crypto.randomUUID(),
        },
        [400],
      );
    }
  }
  for (const chosenPriceUsd of [5, 20, 56]) {
    await member.req(
      "POST",
      "/api/cart/checkout",
      {
        productIds: [1],
        currency: "USD",
        method: "payoneer",
        chosenPriceUsd,
        idempotencyKey: crypto.randomUUID(),
      },
      [400],
    );
  }

  const idem = crypto.randomUUID();
  const first = await member.req("POST", "/api/cart/checkout", {
    productIds: [1, 2],
    currency: "PKR",
    method: "crypto",
    chosenPriceUsd: 35,
    idempotencyKey: idem,
  });
  assert.equal(first.orders.length, 2);
  assert.equal(first.total, 35 * 280 * 100 + 679000);
  const replay = await member.req("POST", "/api/cart/checkout", {
    productIds: [1, 2],
    currency: "PKR",
    method: "crypto",
    chosenPriceUsd: 35,
    idempotencyKey: idem,
  });
  assert.deepEqual(
    replay.orders.map((o) => o.id),
    first.orders.map((o) => o.id),
  );
  await member.req(
    "POST",
    "/api/cart/checkout",
    {
      productIds: [1],
      currency: "PKR",
      method: "crypto",
      chosenPriceUsd: 35,
      idempotencyKey: idem,
    },
    [409],
  );

  for (const chosenPriceUsd of [21, 35, 38, 55]) {
    const cryptoOrder = await member.req("POST", "/api/cart/checkout", {
      productIds: [1],
      currency: "USD",
      method: "crypto",
      chosenPriceUsd,
      idempotencyKey: crypto.randomUUID(),
    });
    // Only the $21 minimum applies the $6 discount on the server too.
    const expectedCents =
      (chosenPriceUsd === 21 ? chosenPriceUsd - 6 : chosenPriceUsd) * 100;
    assert.equal(cryptoOrder.total, expectedCents);
  }

  // Unavailable cart item recovery
  await page.evaluate(() => {
    localStorage.setItem("nfynyty_cart_v1", JSON.stringify([1, 424242]));
    localStorage.setItem("nfynyty_cart_price_v1", "35");
  });
  await page.goto(base + "/cart", { waitUntil: "networkidle" });
  await expect(page.getByTestId("cart-unavailable")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /PROCEED TO CHECKOUT/i }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Update cart", exact: true }).click();
  await expect(page.getByTestId("cart-unavailable")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /PROCEED TO CHECKOUT/i }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: /Remove The Hard Thing First from cart/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your cart is quiet right now." }),
  ).toBeVisible();
  console.log(
    "✓ Server-side slider bounds, idempotent replay, crypto checkout, removed wallet rejection, and unavailable-item recovery verified",
  );

  // Responsive checks across 1440, 1024, 768, 390, and 320px for Products, Step 1, and Step 2
  await page.goto(base + "/products/the-hard-thing-first", {
    waitUntil: "networkidle",
  });
  await page.getByRole("button", { name: "Add to cart", exact: true }).click();
  await page.waitForURL("**/cart");
  for (const [w, h] of [
    [1440, 1000],
    [1024, 900],
    [768, 1024],
    [390, 844],
    [320, 740],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    for (const route of [
      "/products/the-hard-thing-first",
      "/cart",
      "/cart?step=2",
    ]) {
      await page.goto(base + route, { waitUntil: "networkidle" });
      if (route === "/cart") {
        // The entrance transform temporarily makes the panel the offset parent.
        await expect(page.getByTestId("cart-step-1")).toHaveCSS(
          "transform",
          "none",
        );
        const amount = offer.getByText("−$6.00", { exact: true });
        assert.equal(
          await amount.evaluate((el) => el.getClientRects().length),
          1,
          `Discount amount split across lines at ${w}px`,
        );
        // Neither the banner nor the discount row may collapse or move the total.
        const layout = await priceLayout();
        for (const key of ["Home", "End"]) {
          await slider.press(key);
          assert.deepEqual(
            await priceLayout(),
            layout,
            `Price layout shifted at ${w}px`,
          );
        }
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(
        overflow,
        false,
        `Horizontal overflow on ${route} at ${w}px`,
      );
    }
    if (w === 390) {
      await page.goto(base + "/cart", { waitUntil: "networkidle" });
      await page.screenshot({
        path: path.join(out, "cart-step1-mobile.png"),
        fullPage: true,
      });
      await page.goto(base + "/cart?step=2", { waitUntil: "networkidle" });
      await page.screenshot({
        path: path.join(out, "cart-step2-mobile.png"),
        fullPage: true,
      });
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "\nPASS — Product page, animated sky /cart, and 2-step checkout across desktop and mobile.",
  );
} finally {
  await browser.close();
}
