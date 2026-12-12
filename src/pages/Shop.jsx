import React, { useState, useEffect } from "react";
import {
  Link,
  useParams,
  useSearchParams,
  useNavigate,
} from "react-router-dom";
import {
  Check,
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  ShieldCheck,
  CreditCard,
  Building2,
  Wallet,
  LockKeyhole,
  Sprout,
  Globe2,
  CheckCircle2,
  Info,
  Plus,
  Minus,
  Sparkles,
  BookOpen,
  PencilLine,
  Layers,
} from "lucide-react";
import {
  useData,
  useApp,
  api,
  Button,
  Eyebrow,
  Modal,
  Loading,
  ErrorState,
  FormError,
  money,
  date,
  DownloadButton,
  RequireAccount,
  Status,
  TextLink,
  Mark,
} from "../lib";
import { PlannerMockup } from "./Home";
import { ProductMediaGallery } from "../components/ProductMediaGallery";
import { ProductInformation } from "../components/ProductInformation";
import { ProductSummaryCard } from "../components/ProductSummaryCard";
import { useCart } from "../cart/CartContext";
import { productInformation } from "../../shared/product-information";
import {
  FAQAccordion as FAQ,
  FAQPreviewNotice,
} from "../components/FAQAccordion";
import { productFaqItems, faqItems } from "../../shared/faq-content";
export { FAQAccordion as FAQ } from "../components/FAQAccordion";
const faqs = productFaqItems;

export function Shop() {
  const { data, loading, error, reload } = useData("/api/products");
  return (
    <>
      <section className="page-intro shop-intro">
        <div className="container">
          <Eyebrow icon>THOUGHTFUL DIGITAL TOOLS</Eyebrow>
          <h1>
            Better Tools.
            <br />
            <em>Bigger Thinking.</em>
          </h1>
          <p>
            Simple, beautifully considered tools to help you put what you learn
            <br className="desktop-break" /> into practice. Less complexity.
            More room for what matters.
          </p>
          <div className="intro-footnote">
            <FileText size={14} /> Digital, undated, and ready when you are.
          </div>
        </div>
      </section>
      <section className="container shop-section">
        <div className="learn-apply-tools">
          {[
            [BookOpen, "Learn", "Find an idea that helps."],
            [PencilLine, "Apply", "Try one small action."],
            [Layers, "Tools", "Give your practice a home."],
          ].map(([Icon, t, p], i) => (
            <div key={t}>
              <span className="step-number">0{i + 1}</span>
              <Icon size={21} strokeWidth={1.3} />
              <span>
                <strong>{t}</strong>
                <small>{p}</small>
              </span>
              {i < 2 && <ArrowRight className="step-arrow" size={18} />}
            </div>
          ))}
        </div>
        <div className="section-heading">
          <div>
            <Eyebrow>THE DAILY DISCIPLINE COLLECTION</Eyebrow>
            <h2>
              A little structure. <em>Your way.</em>
            </h2>
          </div>
          <span className="small muted">
            Two editions. One thoughtful beginning.
          </span>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} retry={reload} />
        ) : (
          <div className="product-grid">
            {data.products.map((p) => (
              <article className="product-card" key={p.id}>
                <Link className="product-card-art" to={"/products/" + p.slug}>
                  <PlannerMockup tier={p.tier} />
                  {p.tier === "Premium" && (
                    <span className="product-badge">
                      <Sparkles size={12} /> THE COMPLETE PRACTICE
                    </span>
                  )}
                </Link>
                <div className="product-card-content">
                  <div className="product-card-title">
                    <div>
                      <Eyebrow>{p.tier} EDITION</Eyebrow>
                      <h3>{p.name}</h3>
                    </div>
                    <div className="product-price">
                      {money(p.price_usd)}
                      <small>USD · one time</small>
                    </div>
                  </div>
                  <p>{p.tagline}</p>
                  <ul>
                    {p.features.slice(0, 4).map((f) => (
                      <li key={f}>
                        <Check size={14} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Button
                    to={"/products/" + p.slug}
                    secondary={p.tier === "Standard"}
                    arrow
                  >
                    Explore {p.tier.toLowerCase()}
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="shop-assurances">
          <span>
            <Download size={18} /> Instant PDF access after checkout
          </span>
          <span>
            <Sprout size={18} /> Start at your own pace
          </span>
          <span>
            <ShieldCheck size={18} /> A one-time, personal-use purchase
          </span>
        </div>
      </section>
      <section className="shop-philosophy">
        <div className="container">
          <Eyebrow>AN IMPORTANT LITTLE REMINDER</Eyebrow>
          <h2>
            You are the practice.
            <br />
            <em>The planner is just a place to begin.</em>
          </h2>
          <p>
            You don’t need to buy anything to start living more intentionally.
            <br />
            Our knowledge hub is always here, and always free.
          </p>
          <TextLink to="/knowledge">Begin with an idea</TextLink>
        </div>
      </section>
      <section className="container section faq-section">
        <div>
          <Eyebrow>A LITTLE MORE CLARITY</Eyebrow>
          <h2>
            Before you <em>begin.</em>
          </h2>
          <p>
            Simple answers to the things
            <br />
            you might be wondering.
          </p>
        </div>
        <div className="product-faq-content">
          <FAQPreviewNotice />
          <FAQ items={faqs} />
          <Link className="text-link all-faq-link" to="/faq">
            View all {faqItems.length} questions <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </>
  );
}
function PreviewModal({ tier, onClose }) {
  const [page, setPage] = useState("Daily");
  const pages =
    tier === "Premium"
      ? [
          "Daily",
          "Weekly",
          "Monthly",
          "Excuse Breaker",
          "Focus System",
          "Reset System",
        ]
      : ["Daily", "Weekly", "Monthly"];
  return (
    <Modal
      onClose={onClose}
      title="Preview the planner"
      wide
      className="planner-preview-modal"
    >
      <Eyebrow>A LOOK INSIDE / SAMPLE PDF</Eyebrow>
      <h2>A place for a clearer day.</h2>
      <div className="filter-tabs">
        {pages.map((p) => (
          <button
            key={p}
            className={page === p ? "active" : ""}
            onClick={() => setPage(p)}
          >
            {p}
          </button>
        ))}
      </div>
      <div className="planner-page-preview">
        <span className="small-label">
          N F Y N Y T Y &nbsp; V A U L T <span>UNDATED</span>
        </span>
        <h3>
          {page === "Daily"
            ? "A day with intention."
            : page === "Weekly"
              ? "A week, thoughtfully."
              : page === "Monthly"
                ? "See the bigger picture."
                : page === "Excuse Breaker"
                  ? "Meet the resistance."
                  : page === "Focus System"
                    ? "One thing at a time."
                    : "Begin again, gently."}
        </h3>
        <p>Make room for what matters. Let the rest find its place.</p>
        {(page === "Daily"
          ? [
              "DATE / TODAY, I WANT TO FEEL",
              "THE ONE THING THAT MATTERS MOST",
              "THREE SMALL PRIORITIES",
              "TODAY, I AM GLAD I…",
            ]
          : page === "Weekly"
            ? [
                "THIS WEEK MATTERS BECAUSE",
                "MONDAY / TUESDAY / WEDNESDAY",
                "THURSDAY / FRIDAY / WEEKEND",
                "A MOMENT TO REFLECT",
              ]
            : page === "Monthly"
              ? [
                  "MONTH / YEAR",
                  "YOUR MONTH AT A GLANCE",
                  "ONE DIRECTION FOR THIS MONTH",
                  "SOMETHING WORTH REMEMBERING",
                ]
              : page === "Excuse Breaker"
                ? [
                    "WHAT AM I PUTTING OFF?",
                    "WHAT IS MAKING THIS FEEL HARD?",
                    "WHAT IS WITHIN MY CONTROL?",
                    "MY SMALLEST USEFUL NEXT STEP",
                  ]
                : page === "Focus System"
                  ? [
                      "BY THE END OF THIS SESSION, I WILL HAVE…",
                      "MY FOCUS WINDOW",
                      "ONE DISTRACTION I CAN SET ASIDE",
                      "WHAT MOVED FORWARD?",
                    ]
                  : [
                      "WHAT HAPPENED? JUST THE FACTS.",
                      "WHAT DID THIS TEACH ME?",
                      "WHAT CAN I MAKE SMALLER?",
                      "MY NEXT OPPORTUNITY TO RETURN",
                    ]
        ).map((s) => (
          <div className="preview-field" key={s}>
            <span>{s}</span>
            <div />
            <div />
          </div>
        ))}
        <div className="preview-page-footer">
          Small steps. Lasting change. <span>SAMPLE / PREVIEW</span>
        </div>
      </div>
      <p className="small muted centered">
        A simplified screen preview. Your download contains the print-ready A4
        layouts.
      </p>
    </Modal>
  );
}
export function CheckoutModal({
  product: p,
  cartItems,
  initialCurrency = "USD",
  onComplete,
  onClose,
}) {
  const items = cartItems || [p];
  const primary = items[0];
  const { user, demoMode } = useApp();
  const navigate = useNavigate();
  const [currency, setCurrency] = useState(initialCurrency),
    [method, setMethod] = useState("card"),
    [agreed, setAgreed] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [key] = useState(() => crypto.randomUUID());
  const changeMethod = (m) => {
    setMethod(m);
    if (["jazzcash", "easypaisa"].includes(m)) setCurrency("PKR");
  };
  const submit = async (e) => {
    e.preventDefault();
    if (!agreed) {
      setError("Please accept the terms before continuing.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const d = await api(cartItems ? "/api/cart/checkout" : "/api/checkout", {
        method: "POST",
        body: cartItems
          ? {
              productIds: items.map((item) => item.id),
              method,
              currency,
              idempotencyKey: key,
            }
          : { productId: p.id, method, currency, idempotencyKey: key },
      });
      const orders = d.orders || [d.order];
      onComplete?.(orders);
      onClose();
      navigate(
        orders.length === 1 ? "/orders/" + orders[0].id : "/vault?tab=tools",
      );
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };
  return (
    <Modal
      onClose={onClose}
      title="Planner checkout"
      wide
      className="checkout-modal"
    >
      <div className="checkout-heading">
        <Eyebrow>YOUR NEXT SMALL STEP</Eyebrow>
        <h2>A place for your intentions.</h2>
      </div>
      <div className="checkout-layout">
        <div className="checkout-summary">
          <PlannerMockup tier={primary.tier} small />
          <h3>{items.length === 1 ? primary.name : "Your digital products"}</h3>
          <span className="small muted">
            {items.length === 1
              ? primary.tier + " edition"
              : items.length + " products"}{" "}
            · A4 PDF · Personal use
          </span>
          {items.length > 1 && (
            <div className="checkout-cart-lines">
              {items.map((item) => (
                <div key={item.id}>
                  <span>
                    {item.name} · {item.tier}
                  </span>
                  <strong>
                    {money(
                      currency === "USD" ? item.price_usd : item.price_pkr,
                      currency,
                    )}
                  </strong>
                </div>
              ))}
            </div>
          )}
          <div className="checkout-price-row">
            <span>One-time purchase</span>
            <strong>
              {money(
                items.reduce(
                  (sum, item) =>
                    sum +
                    (currency === "USD" ? item.price_usd : item.price_pkr),
                  0,
                ),
                currency,
              )}
            </strong>
          </div>
          <div className="checkout-price-row total">
            <span>Total</span>
            <strong>
              {money(
                items.reduce(
                  (sum, item) =>
                    sum +
                    (currency === "USD" ? item.price_usd : item.price_pkr),
                  0,
                ),
                currency,
              )}
            </strong>
          </div>
          <p>
            <Download size={14} /> Your planner will be available immediately in
            your vault.
          </p>
        </div>
        <form onSubmit={submit}>
          <div className="demo-notice">
            <Info size={18} />
            <div>
              <strong>
                {demoMode
                  ? "You’re in a demo checkout."
                  : "The store is preparing to launch."}
              </strong>
              <p>
                {demoMode
                  ? "No money will be charged. Do not enter card, wallet, or bank details. The order and download are real; the payment is simulated."
                  : "Payments are not yet connected. Online purchases will be available after provider setup."}
              </p>
            </div>
          </div>
          <div className="checkout-account">
            <span className="small-label">DELIVER TO YOUR VAULT</span>
            <strong>{user.name}</strong>
            <span>{user.email}</span>
          </div>
          <label className="field">
            <span>Currency</span>
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => {
                setCurrency(e.target.value);
                if (
                  e.target.value === "USD" &&
                  ["jazzcash", "easypaisa"].includes(method)
                )
                  setMethod("card");
              }}
            >
              <option value="USD">USD — US Dollar</option>
              <option value="PKR">PKR — Pakistani Rupee</option>
            </select>
          </label>
          <fieldset className="payment-methods">
            <legend>
              Payment method <span>(simulation)</span>
            </legend>
            {[
              ["card", CreditCard, "Card", "Visa / Mastercard"],
              ["jazzcash", Wallet, "JazzCash", "Pakistan · PKR"],
              ["easypaisa", Wallet, "Easypaisa", "Pakistan · PKR"],
              ["bank", Building2, "Bank transfer", "Manual payment"],
            ].map(([value, Icon, label, hint]) => (
              <label className={method === value ? "selected" : ""} key={value}>
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={method === value}
                  onChange={() => changeMethod(value)}
                />
                <Icon size={20} strokeWidth={1.5} />
                <span>
                  <strong>{label}</strong>
                  <small>{hint}</small>
                </span>
              </label>
            ))}
          </fieldset>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              required
            />
            <span>
              I agree to the{" "}
              <Link to="/legal/terms" target="_blank">
                Terms of Use
              </Link>{" "}
              and{" "}
              <Link to="/legal/refunds" target="_blank">
                Refund Policy
              </Link>
              . I understand this is a demo, not a real payment.
            </span>
          </label>
          <FormError error={error} />
          <Button
            type="submit"
            className="full-width"
            loading={busy}
            disabled={!demoMode}
          >
            Complete demo order <ArrowRight size={17} />
          </Button>
          <div className="checkout-secure">
            <LockKeyhole size={12} /> No payment details are collected.
          </div>
        </form>
      </div>
    </Modal>
  );
}
export function Product() {
  const { slug: routeSlug } = useParams();
  const slug = routeSlug || "the-hard-thing-first";
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [params] = useSearchParams();
  const { data, loading, error, reload } = useData("/api/products/" + slug);
  const { authRequest } = useApp();
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    if (params.get("checkout") === "1" && data?.product) {
      if (addItem(data.product.id))
        navigate("/cart?checkout=1", { replace: true });
    }
  }, [params, data]);
  if (loading) return <Loading />;
  if (error)
    return (
      <div className="container section">
        <ErrorState message={error} retry={reload} />
      </div>
    );
  const p = data.product;
  const buy = () => {
    if (addItem(p.id)) navigate("/cart");
  };
  return (
    <>
      <section className="container product-detail">
        <nav className="breadcrumb">
          <Link to="/products">Products</Link>
          <ChevronRight size={12} />
          <span>The Hard Thing First</span>
        </nav>
        <div className="product-detail-grid">
          <ProductMediaGallery
            key={`${p.id}-${p.tier}`}
            product={p}
            onPreview={() => setPreview(true)}
            overlayOpen={preview || Boolean(authRequest)}
          />
          <div className="product-detail-copy">
            <Eyebrow>NFYNYTY VAULT</Eyebrow>
            <h1>
              The Hard Thing
              <br />
              <em>First.</em>
            </h1>
            <p className="product-tagline product-information-subtitle">
              {productInformation.subtitle}
            </p>
            <ProductSummaryCard />
            <ProductInformation />
            <Button onClick={buy} className="full-width" arrow>
              Add to cart
            </Button>
            <p className="product-checkout-note">
              <ShieldCheck size={14} />
              {data.demoMode
                ? "Working preview: checkout supplies sample PDFs, not the complete system described above. No real payment is collected."
                : "Payments will open after merchant setup is complete."}
            </p>
          </div>
        </div>
      </section>
      <section className="product-howto">
        <div className="container">
          <div className="section-heading">
            <div>
              <Eyebrow>LEARNING COMES FIRST</Eyebrow>
              <h2>
                Not another to-do list.
                <br />
                <em>A more thoughtful way to begin.</em>
              </h2>
            </div>
          </div>
          <div className="howto-grid">
            {[
              [
                "01",
                "Learn the idea.",
                "Discipline grows through small promises you can keep, not a perfectly planned life. Begin with the practice, not the purchase.",
                "Read about discipline",
                "/knowledge/discipline-is-a-practice-not-a-personality",
              ],
              [
                "02",
                "Try it for yourself.",
                "Choose one meaningful action for tomorrow. Make it small, give it a time, and leave your materials ready. Any piece of paper will do.",
                "Find your focus",
                "/knowledge/the-art-of-doing-one-thing-at-a-time",
              ],
              [
                "03",
                "Make it a practice.",
                "If a little structure helps, use the planner to give your priorities a home. Return when you miss a day. The pages will still be here.",
                "Learn how to return",
                "/knowledge/how-to-start-again-without-starting-over",
              ],
            ].map(([n, h, p, t, l]) => (
              <div key={n}>
                <span className="howto-number">{n}</span>
                <h3>{h}</h3>
                <p>{p}</p>
                <TextLink to={l}>{t}</TextLink>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="container section faq-section">
        <div>
          <Eyebrow>BEFORE YOU BEGIN</Eyebrow>
          <h2>
            A little <em>clarity.</em>
          </h2>
        </div>
        <div className="product-faq-content">
          <FAQPreviewNotice editionNeutral />
          <FAQ items={faqs} />
          <Link className="text-link all-faq-link" to="/faq">
            View all {faqItems.length} questions <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      {preview && (
        <PreviewModal tier={p.tier} onClose={() => setPreview(false)} />
      )}
    </>
  );
}
function OrderDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useData("/api/orders/" + id);
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} retry={reload} />;
  const o = data.order;
  const active = ["paid", "paid_demo"].includes(o.status);
  return (
    <section className="container order-section">
      <div className="order-success-icon">
        <CheckCircle2 size={40} strokeWidth={1.1} />
      </div>
      <Eyebrow>
        {active ? "A SMALL BEGINNING, MADE REAL" : "YOUR ORDER"}
      </Eyebrow>
      <h1>
        {active ? (
          <>
            A little structure.
            <br />
            <em>All yours.</em>
          </>
        ) : (
          <>
            An update to
            <br />
            <em>your order.</em>
          </>
        )}
      </h1>
      <p>
        {active
          ? "Your planner is ready. Take a breath, find a quiet moment, and make the first page your own."
          : "This order has been reversed. Download access is no longer available."}
      </p>
      <div className="order-receipt">
        <div className="receipt-heading">
          <Mark size={32} />
          <span>YOUR ORDER / {o.id}</span>
          <Status value={o.status} />
        </div>
        <div className="receipt-item">
          <FileText size={37} strokeWidth={1.2} />
          <div>
            <h3>{o.name}</h3>
            <span>{o.tier} edition · Digital PDF</span>
          </div>
          <strong>{money(o.total, o.currency)}</strong>
        </div>
        <div className="receipt-info">
          <span>{date(o.created_at)}</span>
          <span>
            Method:{" "}
            {{
              payoneer: "Payoneer",
              easypaisa: "Easypaisa",
              jazzcash: "JazzCash",
              bank: "Bank Transfer",
              crypto: "Crypto",
              card: "Card",
            }[o.method] || o.method}
          </span>
        </div>
        {o.status.includes("demo") && (
          <div className="demo-notice">
            <Info size={17} />
            <p>
              This is a demo order. No payment was collected
              {!active ? " or refunded" : ""}. The PDF is a working sample of
              the product.
            </p>
          </div>
        )}
        {active && <DownloadButton id={o.id} className="full-width" />}
      </div>
      <div className="order-next">
        <TextLink to="/vault">Open my personal vault</TextLink>
        <TextLink to="/knowledge">Keep learning</TextLink>
      </div>
      <p className="small muted">
        Your download stays in your vault, so you can come back anytime.
      </p>
    </section>
  );
}
export function OrderSuccess() {
  return (
    <RequireAccount>
      <OrderDetail />
    </RequireAccount>
  );
}
