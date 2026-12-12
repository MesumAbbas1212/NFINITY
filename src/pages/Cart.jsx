import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Download,
  Gift,
  Globe,
  Headphones,
  Infinity as InfinityIcon,
  Landmark,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Zap,
} from "lucide-react";
import {
  Button,
  ErrorState,
  Eyebrow,
  FormError,
  Loading,
  api,
  money,
  useApp,
} from "../lib";
import { artwork } from "../content/reference-artwork";
import { useCart } from "../cart/CartContext";
import { PageBanner } from "./Connect";
import {
  SLIDER_DEFAULT_PRICE as SLIDER_MIDPOINT,
  SLIDER_MAX_PRICE,
  SLIDER_MIN_PRICE,
  SLIDER_ORIGINAL_PRICE,
  SLIDER_SPECIAL_DISCOUNT,
  playPriceSliderTick,
  sliderNetUsd,
} from "../utils/sliderAudio";

const PRICE_TONE_NEUTRAL = [255, 255, 255]; // #ffffff
const PRICE_TONE_HIGH = [235, 28, 36]; // #EB1C24
const PRICE_TONE_LOW = [0, 158, 73]; // #009E49
const SLIDER_HALF_RANGE = (SLIDER_MAX_PRICE - SLIDER_MIN_PRICE) / 2;
const SPECIAL_DISCOUNT_LABEL = `−$${SLIDER_SPECIAL_DISCOUNT.toFixed(2)}`;

// Neutral at the track midpoint; red toward the max, green toward the min.
function priceTone(value) {
  const position = Math.max(
    -1,
    Math.min(1, (value - SLIDER_MIDPOINT) / SLIDER_HALF_RANGE),
  );
  const target = position > 0 ? PRICE_TONE_HIGH : PRICE_TONE_LOW;
  const intensity = Math.abs(position);
  const rgb = PRICE_TONE_NEUTRAL.map((channel, i) =>
    Math.round(channel + (target[i] - channel) * intensity),
  );
  return `rgb(${rgb.join(", ")})`;
}

// Clamp each sign to its own half of the track; the other stays at neutral.
function stepTones(value) {
  return {
    minus: priceTone(Math.min(value, SLIDER_MIDPOINT)),
    plus: priceTone(Math.max(value, SLIDER_MIDPOINT)),
  };
}

// Fade the banner and summary row together; the discount lands only at full reveal.
function offerReveal(value) {
  return Math.max(
    0,
    Math.min(1, (SLIDER_MIDPOINT - value) / SLIDER_HALF_RANGE),
  );
}

const PAYMENT_CATEGORIES = [
  { id: "international", label: "International", defaultMethod: "payoneer" },
  { id: "crypto", label: "Crypto", defaultMethod: "crypto" },
  { id: "bank", label: "Bank", defaultMethod: "bank" },
];

const PAYMENT_PROVIDERS = [
  {
    id: "payoneer",
    category: "international",
    title: "Payoneer",
    subtitle: "Global transfers. Local withdrawal.",
  },
  {
    id: "crypto",
    category: "crypto",
    title: "USDT",
    subtitle: "Fast. Secure. Global.",
  },
  {
    id: "bank",
    category: "bank",
    title: "Bank Transfer",
    subtitle: "All major banks supported.",
  },
];

function ProviderLogo({ id }) {
  if (id === "payoneer") {
    return (
      <span
        className="cart-provider-logo cart-provider-logo--payoneer"
        aria-hidden="true"
      >
        <svg viewBox="0 0 28 28" width="22" height="22" fill="none">
          <circle
            cx="14"
            cy="14"
            r="9.5"
            stroke="url(#payoneerRing)"
            strokeWidth="3.2"
          />
          <defs>
            <linearGradient
              id="payoneerRing"
              x1="4"
              y1="4"
              x2="24"
              y2="24"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#FF4800" />
              <stop offset="35%" stopColor="#FFB800" />
              <stop offset="70%" stopColor="#00C389" />
              <stop offset="100%" stopColor="#2E6BFF" />
            </linearGradient>
          </defs>
        </svg>
        <span className="cart-provider-wordmark">Payoneer</span>
      </span>
    );
  }
  if (id === "bank") {
    return (
      <span
        className="cart-provider-logo cart-provider-logo--bank"
        aria-hidden="true"
      >
        <Landmark size={20} strokeWidth={1.8} />
      </span>
    );
  }
  return (
    <span
      className="cart-provider-logo cart-provider-logo--crypto"
      aria-hidden="true"
    >
      <span className="cart-coin cart-coin--btc">₿</span>
      <span className="cart-coin cart-coin--eth">Ξ</span>
      <span className="cart-coin cart-coin--usdt">₮</span>
    </span>
  );
}

function CategoryIcon({ id }) {
  if (id === "international") return <Globe size={14} />;
  if (id === "bank") return <Landmark size={14} />;
  if (id === "crypto")
    return (
      <span className="cart-tab-crypto-glyph" aria-hidden="true">
        ₿
      </span>
    );
  return null;
}

export function Cart() {
  const { user, openAuth, refreshAuth } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    ids,
    chosenPrice,
    setChosenPrice,
    removeItem,
    retainAvailable,
    clearCart,
  } = useCart();

  const step = searchParams.get("step") === "2" ? 2 : 1;
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(ids.length > 0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadToken, setReloadToken] = useState(0);

  const [activeCategory, setActiveCategory] = useState("international");
  const [method, setMethod] = useState("payoneer");
  const [busy, setBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    crypto.randomUUID(),
  );

  const idKey = useMemo(() => ids.join(","), [ids]);

  useEffect(() => {
    setIdempotencyKey(crypto.randomUUID());
  }, [idKey, chosenPrice, method]);

  useEffect(() => {
    let active = true;
    if (!ids.length) {
      setQuote({
        products: [],
        unavailableIds: [],
        totals: { USD: 0 },
        demoMode: true,
      });
      setLoading(false);
      setError("");
      return;
    }
    setLoading(true);
    setError("");
    api("/api/cart/quote", {
      method: "POST",
      body: { productIds: ids },
    })
      .then((res) => {
        if (!active) return;
        setQuote(res);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [idKey, reloadToken]);

  const products = quote?.products || [];
  const unavailableIds = quote?.unavailableIds || [];
  const primary = products[0] || null;
  const extraProducts = products.slice(1);

  const goStep = (nextStep) => {
    setCheckoutError("");
    if (nextStep === 2) {
      setSearchParams({ step: "2" });
    } else {
      setSearchParams({});
    }
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  const handlePriceChange = (rawNext) => {
    const next = Math.min(
      SLIDER_MAX_PRICE,
      Math.max(SLIDER_MIN_PRICE, Math.round(Number(rawNext))),
    );
    if (!Number.isFinite(next) || next === chosenPrice) return;
    setChosenPrice(next);
    playPriceSliderTick(next, SLIDER_MIN_PRICE, SLIDER_MAX_PRICE);
  };

  const selectCategory = (categoryId) => {
    setActiveCategory(categoryId);
    const cat = PAYMENT_CATEGORIES.find((c) => c.id === categoryId);
    if (cat) {
      const currentProvider = PAYMENT_PROVIDERS.find((p) => p.id === method);
      if (!currentProvider || currentProvider.category !== categoryId) {
        setMethod(cat.defaultMethod);
      }
    }
  };

  const selectProvider = (providerId, categoryId) => {
    setMethod(providerId);
    setActiveCategory(categoryId);
  };

  const syncUnavailable = () => {
    retainAvailable(products.map((p) => p.id));
    setNotice("Unavailable items were removed from your cart.");
  };

  const tones = stepTones(chosenPrice);
  const reveal = offerReveal(chosenPrice);
  const sliderSavings = SLIDER_ORIGINAL_PRICE - chosenPrice;
  const percentOff = Math.round((sliderSavings / SLIDER_ORIGINAL_PRICE) * 100);
  const discountActive = reveal >= 1;
  const totalSavings =
    sliderSavings + (discountActive ? SLIDER_SPECIAL_DISCOUNT : 0);
  const extraUsd = extraProducts.reduce(
    (sum, item) => sum + item.price_usd / 100,
    0,
  );
  const subtotalUsd = chosenPrice + extraUsd;
  const finalUsd =
    (discountActive ? sliderNetUsd(chosenPrice) : chosenPrice) + extraUsd;

  const submitPayment = async () => {
    if (!products.length || unavailableIds.length > 0) return;
    if (!user) {
      openAuth(
        "/cart?step=2",
        "Sign in or create a free Vault account to save your receipt and instant PDF download.",
      );
      return;
    }
    setBusy(true);
    setCheckoutError("");
    try {
      const currency = "USD";
      const response = await api("/api/cart/checkout", {
        method: "POST",
        body: {
          productIds: products.map((item) => item.id),
          method,
          currency,
          chosenPriceUsd: chosenPrice,
          idempotencyKey,
        },
      });
      const completedOrders = response.orders || [];
      clearCart();
      await refreshAuth();
      navigate(
        completedOrders.length === 1
          ? "/orders/" + completedOrders[0].id
          : "/vault?tab=tools",
      );
    } catch (err) {
      setCheckoutError(err.message);
      setBusy(false);
    }
  };

  const isStep2Active = step === 2 && products.length > 0 && !loading && !error;

  const bannerTopBar = (
    <div className="cart-banner-bar">
      {isStep2Active ? (
        <button
          type="button"
          className="cart-banner-back"
          onClick={() => goStep(1)}
        >
          <ArrowLeft size={14} />
          <span>Back to Cart</span>
        </button>
      ) : (
        <Link to="/products/the-hard-thing-first" className="cart-banner-back">
          <ArrowLeft size={14} />
          <span>Back to Product</span>
        </Link>
      )}
      <span className="cart-secure-pill">
        <Lock size={12} />
        <span>SECURE CHECKOUT</span>
      </span>
    </div>
  );

  return (
    <div className="cart-page-shell">
      <PageBanner
        topBar={bannerTopBar}
        eyebrow={
          isStep2Active
            ? "STEP 2 OF 2 · SECURE CHECKOUT"
            : "STEP 1 OF 2 · YOUR CART"
        }
        title={isStep2Active ? "Complete" : "Review & Choose"}
        accent={isStep2Active ? "Your Order." : "Your Price."}
        description={
          isStep2Active
            ? "Select an international, crypto, or bank payment option for instant digital access."
            : "Adjust what feels fair for your daily discipline planner before secure checkout."
        }
      />

      <section className="container section cart-page" data-quiet-skip>
        {notice && (
          <div className="cart-notice" role="status">
            <span>{notice}</span>
            <button
              type="button"
              className="text-button"
              onClick={() => setNotice("")}
            >
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState
            message={error}
            retry={() => setReloadToken((n) => n + 1)}
          />
        ) : products.length === 0 && unavailableIds.length === 0 ? (
          <div className="cart-empty">
            <ShoppingBag size={30} strokeWidth={1.3} />
            <Eyebrow>EMPTY CART</Eyebrow>
            <h2>Your cart is quiet right now.</h2>
            <p>
              Explore our daily discipline system when you are ready to add a
              digital planner to your practice.
            </p>
            <div className="cart-empty-actions">
              <Button to="/products/the-hard-thing-first" arrow>
                Explore The Hard Thing First
              </Button>
              <Link className="text-link" to="/knowledge">
                Read free essays <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        ) : (
          <>
            {unavailableIds.length > 0 && (
              <div
                className="cart-alert"
                role="alert"
                data-testid="cart-unavailable"
              >
                <div>
                  <strong>
                    {unavailableIds.length === 1
                      ? "One item in your cart is no longer available."
                      : `${unavailableIds.length} items in your cart are no longer available.`}
                  </strong>
                  <p>
                    Remove unavailable items so your summary reflects only
                    active tools before checkout.
                  </p>
                </div>
                <Button variant="secondary" onClick={syncUnavailable}>
                  Update cart
                </Button>
              </div>
            )}

            {products.length > 0 && !isStep2Active && (
              <div
                className="cart-flow-card cart-step-panel"
                data-testid="cart-step-1"
              >
                {/* Product Preview Section */}
                <article
                  className="cart-item cart-product-showcase"
                  data-product-slug={primary.slug}
                >
                  <Link
                    to={"/products/" + primary.slug}
                    className="cart-book-pedestal"
                    aria-label={`View ${primary.name}`}
                  >
                    <img
                      {...artwork("hard-thing-first-book", "240px")}
                      alt={`${primary.name} hardcover planner`}
                    />
                  </Link>

                  <div className="cart-product-details">
                    <div className="cart-product-top">
                      <span className="cart-digital-badge">
                        DIGITAL PRODUCT
                      </span>
                      <button
                        type="button"
                        className="cart-remove"
                        onClick={() => removeItem(primary.id)}
                        aria-label={`Remove ${primary.name} from cart`}
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    </div>

                    <h2>
                      <Link to={"/products/" + primary.slug}>
                        {primary.name}
                      </Link>
                    </h2>
                    <p className="cart-product-subtitle">
                      A Daily Discipline Planner
                    </p>
                    <p className="cart-product-description">
                      Build the habit of tackling your most important goal each
                      day — before distractions take over. Structured guidance
                      to stay focused and make consistent progress.
                    </p>

                    <div className="cart-benefit-strip">
                      <span>
                        <span className="cart-benefit-icon" aria-hidden="true">
                          <Download size={14} />
                        </span>
                        Instant Download
                      </span>
                      <span>
                        <span className="cart-benefit-icon" aria-hidden="true">
                          <InfinityIcon size={14} />
                        </span>
                        Lifetime Access
                      </span>
                      <span>
                        <span className="cart-benefit-icon" aria-hidden="true">
                          <ShieldCheck size={14} />
                        </span>
                        Secure Payment
                      </span>
                    </div>
                  </div>
                </article>

                {extraProducts.length > 0 && (
                  <div className="cart-extra-list">
                    {extraProducts.map((item) => (
                      <article
                        className="cart-item cart-extra-item"
                        key={item.id}
                        data-product-slug={item.slug}
                      >
                        <div>
                          <span className="cart-item-kicker">
                            ADDITIONAL DIGITAL EDITION · {item.tier}
                          </span>
                          <h3>
                            <Link to={"/products/" + item.slug}>
                              {item.name}
                            </Link>
                          </h3>
                        </div>
                        <div className="cart-extra-right">
                          <strong>{money(item.price_usd, "USD")}</strong>
                          <button
                            type="button"
                            className="cart-remove"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.name} from cart`}
                          >
                            <Trash2 size={14} />
                            Remove
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}

                {/* Dark "You Choose the Price" Interactive Slider Card */}
                <section
                  className="cart-price-chooser"
                  aria-labelledby="choose-price-heading"
                  style={{
                    "--price-tone": priceTone(chosenPrice),
                    "--tone-minus": tones.minus,
                    "--tone-plus": tones.plus,
                  }}
                >
                  <div className="cart-price-chooser-header">
                    <h3 id="choose-price-heading">You Choose the Price</h3>
                    <p>
                      Slide to adjust what feels fair — and unlock an extra
                      surprise at checkout.
                    </p>
                  </div>

                  <div className="cart-slider-grid">
                    <div className="cart-price-stat cart-price-stat--original">
                      <strong className="cart-original-strike">
                        ${SLIDER_ORIGINAL_PRICE}
                      </strong>
                      <span>Original Price</span>
                    </div>

                    <div className="cart-slider-center">
                      <div className="cart-slider-controls">
                        <button
                          type="button"
                          className="cart-slider-step cart-slider-step--minus"
                          onClick={() => handlePriceChange(chosenPrice - 1)}
                          disabled={chosenPrice <= SLIDER_MIN_PRICE}
                          aria-label="Decrease chosen price"
                        >
                          <Minus size={15} />
                        </button>

                        <div
                          className="cart-range-wrap"
                          style={{
                            "--slider-pct": `${((chosenPrice - SLIDER_MIN_PRICE) / (SLIDER_MAX_PRICE - SLIDER_MIN_PRICE)) * 100}%`,
                          }}
                        >
                          <input
                            type="range"
                            className="cart-price-range"
                            min={SLIDER_MIN_PRICE}
                            max={SLIDER_MAX_PRICE}
                            step={1}
                            value={chosenPrice}
                            onChange={(e) =>
                              handlePriceChange(Number(e.target.value))
                            }
                            aria-label="You Choose the Price"
                            aria-valuemin={SLIDER_MIN_PRICE}
                            aria-valuemax={SLIDER_MAX_PRICE}
                            aria-valuenow={chosenPrice}
                            aria-valuetext={`$${chosenPrice}`}
                          />
                        </div>

                        <button
                          type="button"
                          className="cart-slider-step cart-slider-step--plus"
                          onClick={() => handlePriceChange(chosenPrice + 1)}
                          disabled={chosenPrice >= SLIDER_MAX_PRICE}
                          aria-label="Increase chosen price"
                        >
                          <Plus size={15} />
                        </button>
                      </div>

                      <div className="cart-chosen-price" aria-live="polite">
                        <strong data-testid="chosen-price-value">
                          ${chosenPrice}
                        </strong>
                        <span>Your Price</span>
                      </div>
                    </div>

                    <div
                      className="cart-price-stat cart-price-stat--savings"
                      data-testid="slider-savings-box"
                    >
                      <strong>Save ${sliderSavings}</strong>
                      <span>({percentOff}% OFF)</span>
                    </div>
                  </div>

                  <div
                    className="cart-special-banner"
                    style={{
                      opacity: reveal,
                      transform: `translateY(${(1 - reveal) * 6}px)`,
                    }}
                    aria-hidden={reveal === 0 ? "true" : undefined}
                  >
                    <div className="cart-special-banner-left">
                      <span className="cart-special-icon" aria-hidden="true">
                        <Gift size={18} />
                      </span>
                      <div>
                        <strong>You have unlocked a special offer!</strong>
                        <span>
                          Additional discount applied:{" "}
                          <bdi>{SPECIAL_DISCOUNT_LABEL}</bdi>
                        </span>
                      </div>
                    </div>
                    <div
                      className="cart-special-total"
                      data-testid="total-savings-pill"
                    >
                      <span>
                        Total Savings: <strong>${totalSavings}</strong>
                      </span>
                      <ChevronRight size={14} aria-hidden="true" />
                    </div>
                  </div>
                </section>

                {/* Step 1 Order Summary & Gold Proceed Button */}
                <section
                  className="cart-step1-summary"
                  aria-label="Order summary"
                >
                  <h3>Order Summary</h3>
                  <div className="cart-summary-lines">
                    <div className="cart-summary-row">
                      <span>The Hard Thing First – Digital Product</span>
                      <strong>${chosenPrice.toFixed(2)}</strong>
                    </div>
                    {extraProducts.map((item) => (
                      <div className="cart-summary-row" key={item.id}>
                        <span>
                          {item.name} ({item.tier} Edition)
                        </span>
                        <strong>${(item.price_usd / 100).toFixed(2)}</strong>
                      </div>
                    ))}
                    <div
                      className="cart-summary-row cart-summary-row--discount"
                      style={{ opacity: reveal }}
                      aria-hidden={reveal === 0 ? "true" : undefined}
                    >
                      <span>
                        <CheckCircle2 size={15} />
                        Special Offer Discount
                      </span>
                      <strong>{SPECIAL_DISCOUNT_LABEL}</strong>
                    </div>
                  </div>

                  <div className="cart-summary-total">
                    <span>Total</span>
                    <strong data-testid="step1-total-usd">
                      ${finalUsd.toFixed(2)}
                    </strong>
                  </div>

                  <button
                    type="button"
                    className="cart-proceed-btn"
                    disabled={unavailableIds.length > 0}
                    onClick={() => goStep(2)}
                  >
                    <span>PROCEED TO CHECKOUT</span>
                    <ArrowRight size={18} />
                  </button>

                  <div className="cart-step1-badges">
                    <span>
                      <Lock size={13} />
                      Secure Checkout
                    </span>
                    <span className="cart-badge-divider" aria-hidden="true" />
                    <span>
                      <Zap size={13} />
                      Instant Access
                    </span>
                  </div>
                </section>
              </div>
            )}

            {isStep2Active && (
              <div
                className="cart-step2-shell cart-step-panel"
                data-testid="cart-step-2"
              >
                <div className="cart-step2-header">
                  <button
                    type="button"
                    className="cart-back-to-cart"
                    onClick={() => goStep(1)}
                  >
                    <ArrowLeft size={15} />
                    <span>Back to Cart</span>
                  </button>
                  <span className="cart-step2-kicker">STEP 2 OF 2</span>
                  <h2>Choose Your Payment Method</h2>
                </div>

                <div className="cart-step2-grid">
                  <div className="cart-step2-left">
                    <div
                      className="cart-method-tabs"
                      role="tablist"
                      aria-label="Payment method categories"
                    >
                      {PAYMENT_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          role="tab"
                          aria-selected={activeCategory === cat.id}
                          className={`cart-method-tab${activeCategory === cat.id ? " is-active" : ""}`}
                          onClick={() => selectCategory(cat.id)}
                        >
                          <CategoryIcon id={cat.id} />
                          <span>{cat.label}</span>
                        </button>
                      ))}
                    </div>

                    <div
                      className="cart-provider-stack"
                      role="radiogroup"
                      aria-label="Payment method"
                    >
                      {PAYMENT_PROVIDERS.map((provider) => {
                        const selected = method === provider.id;
                        const categoryMatch =
                          activeCategory === provider.category;
                        return (
                          <label
                            key={provider.id}
                            className={`cart-provider-card${selected ? " is-selected" : ""}${categoryMatch ? " is-category-match" : ""}`}
                          >
                            <input
                              type="radio"
                              name="paymentMethod"
                              value={provider.id}
                              checked={selected}
                              onChange={() =>
                                selectProvider(provider.id, provider.category)
                              }
                            />
                            <ProviderLogo id={provider.id} />
                            <span className="cart-provider-text">
                              <strong>{provider.title}</strong>
                              <small>{provider.subtitle}</small>
                            </span>
                            <span
                              className="cart-provider-radio"
                              aria-hidden="true"
                            />
                          </label>
                        );
                      })}
                    </div>

                    <FormError message={checkoutError} />

                    {!user && (
                      <div className="cart-signin-hint">
                        <span>
                          A free Vault account saves your receipt and lifetime
                          PDF download.
                        </span>
                        <button
                          type="button"
                          className="cart-signin-btn"
                          onClick={() =>
                            openAuth(
                              "/cart?step=2",
                              "Sign in or create a free Vault account to save your receipt and instant PDF download.",
                            )
                          }
                        >
                          Sign in first →
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      className="cart-pay-now-btn"
                      disabled={busy || unavailableIds.length > 0}
                      onClick={submitPayment}
                    >
                      <span>{busy ? "Processing..." : "Pay Now"}</span>
                      {!busy && <ArrowRight size={18} />}
                    </button>

                    <p className="cart-demo-caption">
                      Working preview: creates a real order in your Vault
                      account with instant sample PDF access. No live charge is
                      collected.
                    </p>
                  </div>

                  <aside
                    className="cart-step2-right"
                    aria-label="Checkout summary and guarantees"
                  >
                    <div className="cart-step2-summary-card">
                      <h3>Order Summary</h3>

                      <div className="cart-mini-product">
                        <div className="cart-mini-thumb">
                          <img
                            {...artwork("hard-thing-first-book", "96px")}
                            alt={`${primary.name} cover`}
                          />
                        </div>
                        <div>
                          <strong>{primary.name}</strong>
                          <span>
                            {products.length > 1
                              ? `${products.length} Digital Products`
                              : "Digital Product"}
                          </span>
                        </div>
                      </div>

                      <div className="cart-step2-totals">
                        <div>
                          <span>Subtotal</span>
                          <strong>${subtotalUsd.toFixed(2)}</strong>
                        </div>
                        <div className="is-discount">
                          <span>Discount</span>
                          <strong>{SPECIAL_DISCOUNT_LABEL}</strong>
                        </div>
                      </div>

                      <div className="cart-step2-grand-total">
                        <span>Total</span>
                        <strong data-testid="step2-total-usd">
                          ${finalUsd.toFixed(2)}
                        </strong>
                      </div>

                      <div className="cart-summary-secure-box">
                        <ShieldCheck size={18} />
                        <div>
                          <strong>Secure Payment</strong>
                          <span>Encrypted and protected checkout</span>
                        </div>
                      </div>
                    </div>

                    <div className="cart-step2-trust-card">
                      <div className="cart-trust-item">
                        <span className="cart-trust-icon" aria-hidden="true">
                          <Lock size={16} />
                        </span>
                        <div>
                          <strong>Secure &amp; Encrypted</strong>
                          <span>Your payment info is safe with us</span>
                        </div>
                      </div>
                      <div className="cart-trust-item">
                        <span className="cart-trust-icon" aria-hidden="true">
                          <Zap size={16} />
                        </span>
                        <div>
                          <strong>Instant Access</strong>
                          <span>Download immediately after payment</span>
                        </div>
                      </div>
                      <div className="cart-trust-item">
                        <span className="cart-trust-icon" aria-hidden="true">
                          <Headphones size={16} />
                        </span>
                        <div>
                          <strong>Dedicated Support</strong>
                          <span>Here to help whenever you need</span>
                        </div>
                      </div>
                    </div>

                    <p className="cart-need-help">
                      Need help? <Link to="/contact">Contact us →</Link>
                    </p>
                  </aside>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
