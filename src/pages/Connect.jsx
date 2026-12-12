import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  MessageSquare,
  Lightbulb,
  Mail,
  Check,
  ShieldCheck,
  Compass,
  Download,
  BookOpen,
  Info,
  Search,
  ChevronRight,
} from "lucide-react";
import { Button, Eyebrow, Field, FormError, useApp, api } from "../lib";
import { artwork } from "../content/reference-artwork";
import { Newsletter } from "./Home";
import { FAQAccordion, FAQPreviewNotice } from "../components/FAQAccordion";
import { faqItems, faqTopics, faqMetadata } from "../../shared/faq-content";

const SKY_HERO_PATHS = new Set([
  "/about",
  "/reflection",
  "/contact",
  "/faq",
  "/cart",
]);

export function PageBanner({
  eyebrow,
  title,
  accent,
  description,
  animatedSky,
  topBar,
}) {
  const { pathname } = useLocation();
  const hasSky = animatedSky ?? SKY_HERO_PATHS.has(pathname);
  return (
    <section
      className={`brand-page-banner${hasSky ? " brand-page-banner--sky" : ""}`}
    >
      {hasSky && (
        <div className="brand-banner-sky" aria-hidden="true" data-quiet-skip>
          <img
            className="brand-banner-sky-image"
            {...artwork("sunset-sky", "100vw")}
            alt=""
            decoding="async"
          />
          <span className="brand-banner-sky-clouds" />
          <span className="brand-banner-sun-flare" />
          <span className="brand-banner-navy-veil" />
        </div>
      )}
      <div className="container brand-banner-content">
        {topBar && <div className="brand-banner-topbar">{topBar}</div>}
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1>
          {title}
          {accent && (
            <>
              <br />
              <span>{accent}</span>
            </>
          )}
        </h1>
        {description && <p>{description}</p>}
      </div>
    </section>
  );
}
const categories = [
  "Productivity",
  "Learning",
  "Creativity",
  "Everyday life",
  "Something else",
];
const subjects = [
  "Product support",
  "Account help",
  "General question",
  "Something else",
];
function MessageForm({ kind }) {
  const reflection = kind === "reflection";
  const { user, demoMode } = useApp();
  const [fields, setFields] = useState({
    name: user?.name || "",
    email: user?.email || "",
    category: categories[0],
    subject: subjects[0],
    message: "",
    agreement: false,
  });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [receipt, setReceipt] = useState(null);
  const update = (name, value) => setFields((f) => ({ ...f, [name]: value }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      setReceipt(
        await api(reflection ? "/api/reflections" : "/api/contact", {
          method: "POST",
          body: fields,
        }),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  if (receipt)
    return (
      <div className="message-confirmation" role="status" data-quiet-skip>
        <span className="message-success-mark">
          <Check size={32} strokeWidth={1.5} />
        </span>
        <Eyebrow>RECEIVED WITH PURPOSE</Eyebrow>
        <h2>
          {reflection
            ? "Your idea has a place here."
            : "Your message is with the studio."}
        </h2>
        <p>
          {reflection
            ? "Thank you for sharing what matters to you. Your reflection is saved privately for the studio to review."
            : "Thank you for reaching out. Your message has been saved to our studio inbox."}
        </p>
        <div className="message-reference">
          <span>Your reference</span>
          <strong>{receipt.reference}</strong>
        </div>
        {receipt.demoMode && (
          <p className="form-preview-note">
            <Info size={15} /> This is a working preview. Your submission is
            saved, but no email is sent.
          </p>
        )}
        <div className="message-confirmation-actions">
          <Button to="/products" arrow>
            Explore our products
          </Button>
          <button
            className="text-button"
            onClick={() => {
              setReceipt(null);
              setFields((f) => ({ ...f, message: "", agreement: false }));
            }}
          >
            Send another {reflection ? "idea" : "message"}
          </button>
        </div>
      </div>
    );
  return (
    <form className="studio-message-form" onSubmit={submit} data-quiet-skip>
      <div className="form-section-heading">
        <span>01</span>
        <div>
          <h3>
            {reflection ? "A little about you." : "Let’s start with you."}
          </h3>
          <p>
            {reflection
              ? "Optional. Leave an email if you’d like us to be able to follow up."
              : "So our team knows who is reaching out."}
          </p>
        </div>
      </div>
      <div className="field-pair">
        <Field
          label={reflection ? "Your name (optional)" : "Your name"}
          value={fields.name}
          onChange={(e) => update("name", e.target.value)}
          autoComplete="name"
          required={!reflection}
          minLength={reflection ? undefined : 2}
          maxLength={70}
          placeholder="Your name"
        />
        <Field
          label={reflection ? "Email address (optional)" : "Email address"}
          type="email"
          value={fields.email}
          onChange={(e) => update("email", e.target.value)}
          autoComplete="email"
          required={!reflection}
          maxLength={254}
          placeholder="you@example.com"
        />
      </div>
      <div className="form-section-heading">
        <span>02</span>
        <div>
          <h3>
            {reflection ? "The idea starts here." : "What can we help with?"}
          </h3>
          <p>
            {reflection
              ? "Think about a real need, a daily friction, or something you wish existed."
              : "The more context you share, the easier it is to understand what you need."}
          </p>
        </div>
      </div>
      {reflection ? (
        <Field label="Where does your idea fit?">
          <select
            value={fields.category}
            onChange={(e) => update("category", e.target.value)}
          >
            {categories.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
      ) : (
        <Field label="Subject">
          <select
            value={fields.subject}
            onChange={(e) => update("subject", e.target.value)}
          >
            {subjects.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
      )}
      <Field
        label={reflection ? "Your idea or reflection" : "Your message"}
        hint="20–4,000 characters. Please don’t include passwords, payment details, or sensitive information."
      >
        <textarea
          rows={7}
          value={fields.message}
          onChange={(e) => update("message", e.target.value)}
          minLength={20}
          maxLength={4000}
          required
          placeholder={
            reflection
              ? "I wish there was a simpler way to…"
              : "Tell us a little about what you need…"
          }
        />
      </Field>
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={fields.agreement}
          onChange={(e) => update("agreement", e.target.checked)}
          required
        />
        <span>
          I agree to share this {reflection ? "reflection" : "message"} with
          NFYNYTY VAULT under the{" "}
          <Link to="/legal/privacy" target="_blank">
            Privacy Policy
          </Link>
          . It will not be posted publicly.
        </span>
      </label>
      {demoMode && (
        <div className="form-preview-note">
          <Info size={16} />
          <span>
            Working preview: submissions are stored in the studio inbox. Please
            use sample details. No automatic email is sent.
          </span>
        </div>
      )}
      <FormError error={error} />
      <Button type="submit" loading={busy} className="message-submit" arrow>
        {reflection ? "Share my idea" : "Send to NFYNYTY VAULT"}
      </Button>
      <p className="message-privacy">
        <ShieldCheck size={14} /> Shared privately. Reviewed thoughtfully.
      </p>
    </form>
  );
}
export function Reflection() {
  return (
    <div className="connect-page">
      <PageBanner
        eyebrow="BUILT WITH YOU"
        title="Your Ideas"
        accent="Shape What’s Next."
        description="Real people. Real ideas. Real impact. The next purposeful solution could begin with something you share."
      />
      <section className="container connect-layout">
        <aside className="connect-aside">
          <Lightbulb size={42} strokeWidth={1.1} />
          <h2>We start by listening.</h2>
          <p>
            Tell us what you need, what you wish existed, or the product you
            believe should be created. Your voice helps shape our future
            creations.
          </p>
          <div className="connect-prompts">
            <h3>A place to begin</h3>
            <span>
              <span>01</span> What feels harder than it needs to?
            </span>
            <span>
              <span>02</span> What would make your day better?
            </span>
            <span>
              <span>03</span> What do you wish someone would build?
            </span>
          </div>
          <div className="connect-note">
            <Compass size={23} />
            <p>Beyond categories. Grounded in real needs.</p>
          </div>
        </aside>
        <div className="connect-form-card">
          <MessageForm kind="reflection" />
        </div>
      </section>
      <section className="container connect-closing">
        <h2>
          Small observations.
          <br />
          <em>Meaningful possibilities.</em>
        </h2>
        <p>
          Every idea is considered. Submitting an idea doesn’t guarantee a
          product or a reply, but it gives the studio a clearer view of what
          matters.
        </p>
      </section>
    </div>
  );
}
export function Contact() {
  return (
    <div className="connect-page">
      <PageBanner
        eyebrow="LET’S CONNECT"
        title="A conversation"
        accent="can be a beginning."
        description="A question about a product, a little help with your account, or something you’d like us to know. We’re listening."
      />
      <section className="container connect-layout">
        <aside className="connect-aside">
          <MessageSquare size={40} strokeWidth={1.1} />
          <h2>
            A direct line
            <br />
            to the studio.
          </h2>
          <p>
            Share a question or leave a message. You don’t need an account to
            get in touch.
          </p>
          <div className="contact-paths">
            <Link to="/faq">
              <BookOpen size={21} />
              <span>
                <strong>A quick answer?</strong>
                <small>Browse the frequently asked questions.</small>
              </span>
              <ArrowRight size={17} />
            </Link>
            <Link to="/reflection">
              <Lightbulb size={21} />
              <span>
                <strong>Something we should build?</strong>
                <small>Share your idea on the Reflection Page.</small>
              </span>
              <ArrowRight size={17} />
            </Link>
            <Link to="/vault?tab=tools">
              <Download size={21} />
              <span>
                <strong>Looking for a download?</strong>
                <small>Your purchased tools live in your vault.</small>
              </span>
              <ArrowRight size={17} />
            </Link>
          </div>
          <p className="contact-safety">
            <ShieldCheck size={16} /> Never send passwords, card numbers, wallet
            PINs, or identity documents.
          </p>
        </aside>
        <div className="connect-form-card">
          <MessageForm kind="contact" />
        </div>
      </section>
    </div>
  );
}
export function FAQPage() {
  const location = useLocation();
  const hash = location.hash.slice(1);
  const requestedId = faqItems.some((item) => item.id === hash) ? hash : null;
  const [category, setCategory] = useState("All questions"),
    [query, setQuery] = useState("");
  useEffect(() => {
    if (requestedId) {
      setCategory("All questions");
      setQuery("");
    }
  }, [requestedId, location.key]);
  const groups = [
    { label: "All questions", count: faqItems.length },
    ...faqTopics,
  ];
  const term = query.trim().toLowerCase();
  const filtered = faqItems.filter(
    (item) =>
      (category === "All questions" || item.category === category) &&
      `${item.question} ${item.answer} ${item.category}`
        .toLowerCase()
        .includes(term),
  );
  return (
    <>
      <PageBanner
        eyebrow="THE HARD THING FIRST / FAQ"
        title="Good questions."
        accent="Clear answers."
        description={faqMetadata.introduction}
      />
      <section className="container faq-page-content">
        <FAQPreviewNotice />
        <div className="faq-page-toolbar">
          <div className="search-input">
            <Search size={18} />
            <input
              aria-label="Search frequently asked questions"
              placeholder="Search the planner, delivery, ownership, support…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <span role="status" aria-live="polite">
            {filtered.length} {filtered.length === 1 ? "answer" : "answers"}
          </span>
        </div>
        <div className="faq-page-layout">
          <nav className="faq-category-nav" aria-label="FAQ topics">
            {groups.map((group) => (
              <button
                type="button"
                key={group.label}
                className={category === group.label ? "active" : ""}
                aria-pressed={category === group.label}
                onClick={() => setCategory(group.label)}
              >
                <span>{group.label}</span>
                <span className="faq-category-count" aria-hidden="true">
                  {group.count}
                </span>
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            ))}
          </nav>
          <div className="faq-page-answers">
            {filtered.length ? (
              <FAQAccordion
                key={category + query}
                items={filtered}
                numbered
                sectioned={category === "All questions"}
                requestedId={requestedId}
                focusToken={location.key}
              />
            ) : (
              <div className="empty-state">
                <Search size={28} />
                <h3>No matching answer just yet.</h3>
                <p>Try another phrase or clear the topic filter.</p>
                <Button
                  onClick={() => {
                    setCategory("All questions");
                    setQuery("");
                  }}
                  secondary
                >
                  Show all questions
                </Button>
                <Link className="text-link" to="/contact">
                  Contact NFYNYTY VAULT <ArrowRight size={16} />
                </Link>
              </div>
            )}
          </div>
        </div>
        <div className="faq-contact-banner">
          <div>
            <h2>Still have a question?</h2>
            <p>A conversation is always a good next step.</p>
          </div>
          <Button to="/contact" arrow>
            Contact NFYNYTY VAULT
          </Button>
        </div>
      </section>
    </>
  );
}
export function NewsletterPage() {
  return (
    <>
      <PageBanner
        eyebrow="IDEAS WORTH KEEPING"
        title="A thoughtful note."
        accent="A little possibility."
        description="Product updates, practical ideas, and purposeful things from the vault."
      />
      <Newsletter />
    </>
  );
}
