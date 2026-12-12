import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  ChevronRight,
  ShieldCheck,
  Mail,
  Check,
  Compass,
  Info,
} from "lucide-react";
import { Eyebrow, Button, Field, FormError, api, Mark, useApp } from "../lib";
const policies = {
  privacy: {
    label: "Privacy Policy",
    title: "Your trust belongs here.",
    intro:
      "A clear explanation of what this working preview stores, why it stores it, and what remains to be configured before a public launch.",
    sections: [
      [
        "What we store",
        "When you register, we store your name, email address, a password hash, and account settings. We also store the articles and reflections you save, articles you mark as read, your orders, downloads logged as activity events, newsletter subscription preference, and any Contact messages or Reflection ideas you submit. These submissions may include your name, email address, category, message, consent version, and timestamps; they are kept in the private studio inbox and are not published publicly.",
      ],
      [
        "Passwords and account security",
        "Passwords are hashed with bcrypt; we do not store the password itself. Session identifiers are held in HTTP-only cookies, and only a hash of the session token is stored in the database. Optional time-based two-factor authentication is available for personal accounts. If enabled, the site stores the authenticator secret so it can verify your codes. Keep your setup key in a secure password manager.",
      ],
      [
        "Essential account cookies",
        "The essential vault_session cookie keeps you signed in for up to seven days. It is HTTP-only and uses same-site protection. Blocking essential cookies can prevent login. Your browser also stores the product IDs in your cart using local storage, so your selection survives a refresh. No prices, passwords, or payment credentials are stored in that cart data. This website does not use marketing or visitor-tracking cookies.",
      ],
      [
        "Payments and sensitive information",
        "Checkout in this preview is simulated. It collects no card number, wallet PIN, bank password, or real payment credential. Never enter sensitive financial information into this preview.",
      ],
      [
        "Newsletter preferences",
        "Submitting the newsletter form records your email and consent to receive thoughtful updates from the site. No email is sent automatically by this preview. An administrator can export active subscribers to a consent-based mailing service. You may unsubscribe through the link below at any time.",
      ],
      [
        "Who can access information",
        "The site operator and authorized studio administrators can access the information necessary to manage accounts, orders, content, subscriptions, and the private Contact/Reflection inbox. Your personal vault and purchased files require your account to access. This implementation does not include advertising trackers or sell data.",
      ],
      [
        "Retention, access, and deletion",
        "Records remain in the SQLite database until the site operator removes them or applies a retention policy. Production retention periods, a monitored privacy contact, and a verified process for access and deletion requests must be configured before a public launch. For this private preview, contact the person who provided you with the website to request removal of your data.",
      ],
      [
        "An important preview note",
        "Shared demo accounts are available to anyone with access to this preview. Do not put personal or sensitive information in them. Infrastructure providers may maintain their own security logs. The site owner must review this draft policy, hosting arrangements, and any international data transfers before commercial use.",
      ],
    ],
  },
  terms: {
    label: "Terms of Use",
    title: "A thoughtful shared space.",
    intro:
      "These draft terms describe how this preview works. The site owner must review and finalize legal terms before a commercial launch.",
    sections: [
      [
        "The purpose of the vault",
        "NFYNYTY VAULT provides general educational ideas about discipline, focus, consistency, peaceful productivity, and personal growth. Content is not individualized medical, psychological, legal, or financial advice. Adapt practices to your circumstances and seek qualified support where needed.",
      ],
      [
        "Your account",
        "Provide an email address you control and keep your sign-in details secure. You are responsible for activity under your personal account. Shared demo accounts exist only to explore the software; do not use them for personal information or real business transactions.",
      ],
      [
        "Use the space responsibly",
        "Do not attempt unauthorized access, introduce malicious code, impersonate others, or distribute unlawful content. Administrative actions and significant account events are recorded in an activity log. The operator may restrict misuse.",
      ],
      [
        "Digital tools and personal use",
        "Planner PDFs are licensed for your own personal use. You may print or annotate your copy as often as you need. You may not resell, redistribute, upload the files publicly, or present the designs as your own. Software and third-party annotation apps are not included.",
      ],
      [
        "Prices and demo checkout",
        "Prices are illustrative launch settings and can be edited by the administrator. USD and PKR prices are stored independently and are not a live exchange-rate conversion. Every completed checkout in this preview is marked as a demo. No funds are collected. Live purchases are disabled until payment processing and merchant arrangements are configured.",
      ],
      [
        "Access and availability",
        "The operator aims to keep purchased downloads accessible in your account. Download and save your own copy. A preview is not a service-level commitment, and availability or content may change. Reversing a demo order removes download access for that order.",
      ],
      [
        "Intellectual property and quotations",
        "The site’s original articles, reflections, and planner designs belong to NFYNYTY VAULT, subject to applicable law. Classic quotations identify their source and, where relevant, their translation. Share short quotations with attribution; do not copy or redistribute the full library or products.",
      ],
      [
        "Before public launch",
        "The site owner must supply their legal business identity, monitored support contact, jurisdiction-specific consumer terms, and any required tax or commercial disclosures. Nothing in these draft terms is intended to remove rights that cannot legally be waived.",
      ],
    ],
  },
  refunds: {
    label: "Refund Policy",
    title: "Clarity, before you begin.",
    intro:
      "This preview does not take real payments. The following explains demo order reversals and the refund process that must be finalized for launch.",
    sections: [
      [
        "No real charges in this preview",
        "Completing checkout creates a database order and gives you access to a sample planner PDF. It does not charge a card, wallet, or bank account. A “demo reversal” changes the order record; it does not send money.",
      ],
      [
        "Reversing a demo order",
        "A studio administrator can reverse a completed demo order. The order remains in your history as reversed and its download access is revoked. A demo reversal does not move or refund real money.",
      ],
      [
        "Digital delivery problems",
        "If you cannot download a file, first sign in to the account used for checkout and open My digital tools in your vault. The order page provides a fresh download link. For a missing or corrupt file, ask the site operator to restore the original download.",
      ],
      [
        "The policy for a commercial launch",
        "Before taking real payments, the business must publish a definite refund request window, eligibility criteria, support channel, response times, applicable consumer-law exceptions, and how each payment method will be refunded. Live purchases remain unavailable in this implementation.",
      ],
      [
        "Know what you are receiving",
        "Each tool page lists the format, page types, intended use, and edition differences. Preview the pages before beginning. The planner is a supportive tool, not a guarantee of productivity, income, personal transformation, or any other particular outcome.",
      ],
    ],
  },
};
export function Legal() {
  const { type } = useParams();
  const p = policies[type];
  if (!p) return <NotFound />;
  return (
    <section className="container legal-page">
      <nav className="breadcrumb">
        <Link to="/">The vault</Link>
        <ChevronRight size={12} />
        <span>{p.label}</span>
      </nav>
      <Eyebrow>GOOD TO KNOW / {p.label.toUpperCase()}</Eyebrow>
      <h1>{p.title}</h1>
      <div className="legal-date">
        Draft preview policy · Updated October 16, 2026
      </div>
      <p className="legal-intro">{p.intro}</p>
      <div className="legal-content">
        {p.sections.map(([h, t], i) => (
          <section key={h}>
            <span>0{i + 1}</span>
            <div>
              <h2>{h}</h2>
              <p>{t}</p>
            </div>
          </section>
        ))}
      </div>
      <div className="legal-bottom">
        <ShieldCheck size={23} />
        <p>Thoughtful choices begin with clear information.</p>
        {type === "privacy" ? (
          <Button to="/unsubscribe" secondary>
            Manage newsletter subscription <ArrowRight size={15} />
          </Button>
        ) : (
          <Button to="/" secondary>
            Back to the vault <ArrowRight size={15} />
          </Button>
        )}
      </div>
      <div className="legal-crosslinks">
        {Object.entries(policies)
          .filter(([k]) => k !== type)
          .map(([k, v]) => (
            <Link key={k} to={"/legal/" + k}>
              {v.label}
            </Link>
          ))}
      </div>
    </section>
  );
}
export function Unsubscribe() {
  const [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false),
    [done, setDone] = useState(false),
    [error, setError] = useState("");
  return (
    <section className="container unsubscribe-page">
      <div className="auth-mark">
        {done ? <Check size={30} /> : <Mail size={29} />}
      </div>
      <Eyebrow>YOUR INBOX, YOUR CHOICE</Eyebrow>
      <h1>{done ? "A little more quiet." : "A little less in your inbox."}</h1>
      <p>
        {done
          ? "If that address was subscribed, it has now been removed from the active mailing list. You’re always welcome back."
          : "Enter your email to unsubscribe from thoughtful notes from the vault. No sign-in needed."}
      </p>
      {done ? (
        <Button to="/" secondary>
          Back to the vault <ArrowRight size={16} />
        </Button>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await api("/api/newsletter/unsubscribe", {
                method: "POST",
                body: { email },
              });
              setDone(true);
            } catch (e) {
              setError(e.message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field
            label="Your email address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="you@example.com"
          />
          <FormError error={error} />
          <Button type="submit" className="full-width" loading={busy}>
            Unsubscribe <ArrowRight size={16} />
          </Button>
        </form>
      )}
    </section>
  );
}
export function NotFound() {
  return (
    <section className="container not-found">
      <Compass size={41} strokeWidth={1.1} />
      <Eyebrow>A SMALL DETOUR / 404</Eyebrow>
      <h1>
        Not every path
        <br />
        <em>leads to a page.</em>
      </h1>
      <p>
        This one seems to have wandered. There’s plenty of good
        <br className="desktop-break" /> waiting for you back in the vault.
      </p>
      <Button to="/" arrow>
        Find your way home
      </Button>
      <Link to="/knowledge" className="text-link">
        Or begin with a useful idea <ArrowRight size={15} />
      </Link>
    </section>
  );
}
