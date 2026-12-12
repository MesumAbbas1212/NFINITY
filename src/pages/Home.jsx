import { artwork } from "../content/reference-artwork";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Lightbulb,
  Infinity as InfinityIcon,
  Check,
  Mail,
  ShieldCheck,
  Download,
  Sprout,
  Leaf,
  Target,
  Repeat2,
} from "lucide-react";
import { Button, Eyebrow, FormError, useData, api } from "../lib";

export const pillars = [
  {
    name: "Discipline",
    icon: Sprout,
    text: "Show up for yourself.\nOne small promise at a time.",
    className: "discipline",
    note: "Build a practice",
  },
  {
    name: "Focus",
    icon: Target,
    text: "Quiet the noise.\nMake space for what matters.",
    className: "focus",
    note: "Protect your attention",
  },
  {
    name: "Consistency",
    icon: Repeat2,
    text: "Small steps, repeated.\nThat’s where change begins.",
    className: "consistency",
    note: "Find your rhythm",
  },
  {
    name: "Peaceful Productivity",
    icon: Leaf,
    text: "Do meaningful work.\nWithout losing your peace.",
    className: "peace",
    note: "Do less, with intention",
  },
];
export function Newsletter({ compact = false }) {
  const [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false),
    [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/newsletter", { method: "POST", body: { email } });
      setDone(true);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section
      className={"newsletter-section " + (compact ? "newsletter-compact" : "")}
    >
      <div className="container newsletter-inner">
        <div className="newsletter-copy">
          <Eyebrow icon>A LITTLE GOOD IN YOUR INBOX</Eyebrow>
          <h2>
            A thoughtful note.
            <br />
            <em>A quieter inbox.</em>
          </h2>
          <p>
            Practical ideas, gentle reminders, and things worth keeping.
            <br className="desktop-break" /> A little perspective, when we have
            something meaningful to share.
          </p>
        </div>
        <div className="newsletter-form-wrap">
          {done ? (
            <div className="newsletter-success">
              <div className="success-icon">
                <Check size={21} />
              </div>
              <h3>You’re in good company.</h3>
              <p>You’re on the list. Start with a little something from us.</p>
              <a
                className="text-link"
                href="/api/resources/starting-small"
                download
              >
                Download your small-step worksheet <Download size={17} />
              </a>
              <small>
                No email is sent in this preview. Your subscription is saved.
              </small>
            </div>
          ) : (
            <form onSubmit={submit}>
              <label htmlFor="newsletter-email" className="small-label">
                MAKE A LITTLE ROOM FOR GROWTH
              </label>
              <div className="newsletter-input">
                <Mail size={18} />
                <input
                  id="newsletter-email"
                  type="email"
                  placeholder="Your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  maxLength={254}
                />
                <Button loading={busy} type="submit">
                  Count me in <ArrowRight size={16} />
                </Button>
              </div>
              <FormError error={error} />
              <small>
                <ShieldCheck size={13} /> Only thoughtful things. Unsubscribe
                anytime.
              </small>
              <p className="consent">
                By joining, you agree to our{" "}
                <Link to="/legal/privacy">Privacy Policy</Link>. A free
                worksheet is ready after signup.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
export function PlannerMockup({ tier = "Standard", small = false }) {
  return (
    <div
      className={`planner-scene branded-planner ${tier.toLowerCase()} ${small ? "planner-small" : ""}`}
      aria-label={`${tier} edition of The Hard Thing First`}
    >
      <img
        {...artwork("hard-thing-first-book", "(max-width: 780px) 70vw, 32vw")}
        alt="The Hard Thing First — a powerful discipline planner"
        loading="lazy"
        width="230"
        height="299"
      />
      <span className="edition-label">
        {tier} edition <span>Digital PDF</span>
      </span>
    </div>
  );
}

export function Home() {
  const { data } = useData("/api/home");
  const featured = data?.featuredProduct;
  const productLink = featured ? "/products/" + featured.slug : "/products";
  return (
    <>
      <section className="reference-hero">
        <img
          className="hero-photo reference-hero-art"
          {...artwork("mountain-hero", "100vw")}
          alt="A person looking toward a golden sunrise from a mountain summit"
          fetchPriority="high"
          width="1524"
          height="704"
        />
        <div className="container reference-hero-inner">
          <div className="hero-copy">
            <Eyebrow>NFYNYTY VAULT</Eyebrow>
            <h1>
              <span>Purpose Beyond</span>
              <strong>Categories.</strong>
            </h1>
            <h2 className="hero-subtitle">Ideas Into Solutions.</h2>
            <p>
              NFYNYTY VAULT is an independent digital brand dedicated to
              creating purposeful digital products that address real needs,
              solve problems, and bring ideas to life.
            </p>
            <p>
              Built on the belief that meaningful innovation begins with
              understanding what people need, NFYNYTY VAULT welcomes ideas from
              the people it serves, giving them a voice in what gets created
              next.
            </p>
            <div className="hero-ctas">
              <Link
                className="button reference-button reference-button-outline"
                to="/products"
              >
                Explore our products <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="purpose-section">
        <div className="container purpose-grid">
          <div className="purpose-introduction">
            <Eyebrow>
              WHAT IS NFYNYTY VAULT <span className="gold-rule" />
            </Eyebrow>
            <h2>
              More Than
              <br />
              Just Products.
            </h2>
            <p>
              NFYNYTY VAULT is a growing digital brand built to create
              purposeful solutions for real people, real needs and a better
              tomorrow.
            </p>
            <Link className="text-link reference-text-link" to="/about">
              Learn more about us <ArrowRight size={18} />
            </Link>
          </div>
          {[
            [
              Compass,
              "Purposeful",
              "Creation",
              "Every product is built\nwith a clear purpose—\nto solve, support and\ncreate value.",
            ],
            [
              Lightbulb,
              "Real Needs,",
              "Real People",
              "We listen to the people\nwe serve, because the\nbest ideas come from\nreal needs.",
            ],
            [
              InfinityIcon,
              "Beyond",
              "Categories",
              "From productivity and\nlearning to creativity\nand innovation, we create\nacross multiple categories.",
            ],
          ].map(([Icon, first, second, copy]) => (
            <div className="purpose-pillar" key={first} data-quiet-block>
              <Icon size={47} strokeWidth={1.25} />
              <h3>
                {first}
                <br />
                {second}
              </h3>
              <p>{copy}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="reference-feature">
        <img
          className="reference-feature-image"
          {...artwork("featured-planner-scene", "100vw")}
          alt="The Hard Thing First planner at sunrise. Small steps. Big changes."
          loading="lazy"
          width="1722"
          height="624"
          data-quiet-image
        />
        <div className="container reference-feature-inner">
          <div className="reference-feature-copy">
            <Eyebrow>FEATURED PRODUCT</Eyebrow>
            <h2>
              The Hard Thing<strong>First</strong>
            </h2>
            <span className="feature-subtitle">
              A powerful discipline planner
            </span>
            <p>
              Build the discipline to do what matters most. The Hard Thing First
              helps you focus, take action and create real progress—one day at a
              time.
            </p>
            <Link
              className="button reference-button reference-button-gold"
              to={productLink}
            >
              Explore the planner <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>
      <section className="reference-ideas">
        <div className="container reference-ideas-inner">
          <div className="reference-ideas-copy">
            <Eyebrow>BUILT WITH YOU</Eyebrow>
            <h2>
              Your Ideas
              <br />
              Shape What’s Next.
            </h2>
            <p>
              Through our Reflection Page, you can share what you need, what you
              wish existed, or the product you believe should be created. Your
              voice helps shape our future creations.
            </p>
            <Link className="text-link reference-text-link" to="/reflection">
              Share your idea <ArrowRight size={18} />
            </Link>
          </div>
          <Link
            className="reference-ideas-art"
            to="/reflection"
            aria-label="Open the Reflection Page and share your idea"
          >
            <img
              {...artwork(
                "reflection-mountains",
                "(max-width: 780px) 100vw, 55vw",
              )}
              alt="Real People. Real Ideas. Real Impact. Reflection Page."
              loading="lazy"
              width="414"
              height="177"
              data-quiet-image
            />
          </Link>
        </div>
      </section>
    </>
  );
}
