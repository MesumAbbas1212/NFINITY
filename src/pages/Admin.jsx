import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquare,
  BookOpen,
  Quote,
  ShoppingBag,
  Users,
  Mail,
  Activity,
  FileText,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Pencil,
  Trash2,
  Search,
  Download,
  Check,
  X,
  ChevronRight,
  Database,
  CircleDollarSign,
  Wallet,
  Eye,
  EyeOff,
  Info,
  RefreshCcw,
  ShieldCheck,
  Settings2,
  Sprout,
  ExternalLink,
  Clock,
} from "lucide-react";
import {
  useApp,
  useData,
  api,
  RequireAccount,
  Button,
  Eyebrow,
  Modal,
  Loading,
  ErrorState,
  EmptyState,
  Field,
  FormError,
  money,
  date,
  Status,
  TextLink,
} from "../lib";
import { StudioLayout } from "../components/StudioLayout";
import { InboxPanel } from "../components/InboxPanel";
import { ArticleBody, categories } from "./Library";
import { PlannerMockup } from "./Home";
const tabs = [
  ["overview", LayoutDashboard, "Overview"],
  ["articles", BookOpen, "Knowledge Hub"],
  ["quotes", Quote, "Quotes Library"],
  ["products", ShoppingBag, "Digital tools"],
  ["orders", FileText, "Orders"],
  ["inbox", MessageSquare, "Studio inbox"],
  ["subscribers", Mail, "Newsletter"],
  ["activity", Activity, "Activity log"],
];
function ConfirmModal({ title, text, label = "Confirm", onConfirm, onClose }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <Modal onClose={onClose} title={title} className="confirm-modal">
      <div className="confirm-icon">
        <Info size={25} />
      </div>
      <h2>{title}</h2>
      <p>{text}</p>
      <FormError error={error} />
      <div className="modal-actions">
        <Button secondary onClick={onClose}>
          Keep as is
        </Button>
        <Button
          className="button-danger"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onConfirm();
              onClose();
            } catch (e) {
              setError(e.message);
              setBusy(false);
            }
          }}
        >
          {label}
        </Button>
      </div>
    </Modal>
  );
}
function ArticleEditor({ article, onClose, onSave }) {
  const blank = {
    title: "",
    slug: "",
    excerpt: "",
    category: "Discipline",
    duration: 3,
    image: "/images/intentional-morning.jpg",
    content: "",
    status: "draft",
    featured: 0,
  };
  const [form, setForm] = useState(article || blank),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [preview, setPreview] = useState(false),
    [slugEdited, setSlugEdited] = useState(!!article);
  const change = (k, v) =>
    setForm((f) => ({
      ...f,
      [k]: v,
      ...(k === "title" && !slugEdited
        ? {
            slug: v
              .toLowerCase()
              .replace(/[^a-z0-9 ]/g, "")
              .trim()
              .replace(/\s+/g, "-"),
          }
        : {}),
    }));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/articles" + (article ? "/" + article.id : ""), {
        method: article ? "PUT" : "POST",
        body: form,
      });
      onSave();
      onClose();
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  };
  return (
    <Modal
      onClose={onClose}
      title={article ? "Edit article" : "Create an article"}
      wide
      className="editor-modal"
    >
      <Eyebrow>THE KNOWLEDGE HUB / STUDIO EDITOR</Eyebrow>
      <h2>
        {article ? "Make a good idea clearer." : "Make room for a good idea."}
      </h2>
      <form onSubmit={submit}>
        <Field
          label="Article title"
          value={form.title}
          onChange={(e) => change("title", e.target.value)}
          required
          minLength={5}
          maxLength={150}
          placeholder="An idea worth sharing…"
        />
        <div className="form-grid">
          <Field
            label="Article URL"
            value={form.slug}
            onChange={(e) => {
              setSlugEdited(true);
              change("slug", e.target.value);
            }}
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            hint="Lowercase words, separated by hyphens."
          />
          <Field label="Topic">
            <select
              value={form.category}
              onChange={(e) => change("category", e.target.value)}
            >
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="A short introduction">
          <textarea
            rows={2}
            value={form.excerpt}
            onChange={(e) => change("excerpt", e.target.value)}
            minLength={10}
            maxLength={300}
            required
            placeholder="What will the reader take away?"
          />
        </Field>
        <div className="form-grid three">
          <Field label="Cover image">
            <select
              value={form.image}
              onChange={(e) => change("image", e.target.value)}
            >
              <option value="/images/intentional-morning.jpg">
                A thoughtful morning
              </option>
              <option value="/images/one-thing.jpg">A quieter workspace</option>
              <option value="/images/quiet-forest.jpg">The forest path</option>
            </select>
          </Field>
          <Field
            label="Reading time (minutes)"
            type="number"
            min={1}
            max={60}
            required
            value={form.duration}
            onChange={(e) => change("duration", Number(e.target.value))}
          />
          <Field label="Visibility">
            <select
              value={form.status}
              onChange={(e) => change("status", e.target.value)}
            >
              <option value="draft">Draft — just the studio</option>
              <option value="published">Published — everyone</option>
            </select>
          </Field>
        </div>
        <div className="editor-content-heading">
          <span className="small-label">THE ARTICLE</span>
          <div className="small-tabs">
            <button
              type="button"
              className={!preview ? "active" : ""}
              onClick={() => setPreview(false)}
            >
              <Pencil size={13} /> Write
            </button>
            <button
              type="button"
              className={preview ? "active" : ""}
              onClick={() => setPreview(true)}
            >
              <Eye size={13} /> Preview
            </button>
          </div>
        </div>
        {preview ? (
          <div className="editor-preview article-body">
            <ArticleBody
              content={form.content || "Your good idea will appear here."}
            />
          </div>
        ) : (
          <>
            <textarea
              className="article-editor-textarea"
              value={form.content}
              onChange={(e) => change("content", e.target.value)}
              rows={12}
              minLength={50}
              maxLength={40000}
              required
              placeholder={
                "Begin with a clear thought.\n\n## A useful heading\n\nA practical paragraph.\n\n- One small step\n- Another thoughtful action\n\n> An idea worth remembering."
              }
            />
            <small className="editor-hint">
              Use ## for headings, - for lists, and &gt; for a reflection.
              Separate blocks with an empty line. HTML is never rendered.
            </small>
          </>
        )}
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={!!form.featured}
            onChange={(e) => change("featured", e.target.checked ? 1 : 0)}
          />
          <span>Feature this idea on the homepage</span>
        </label>
        <FormError error={error} />
        <div className="modal-actions">
          <Button secondary type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {form.status === "published" ? "Save & publish" : "Save draft"}
            <Check size={16} />
          </Button>
        </div>
      </form>
    </Modal>
  );
}
function QuoteEditor({ quote, onClose, onSave }) {
  const [form, setForm] = useState(
      quote || { text: "", author: "", source: "", category: "Focus" },
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const change = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <Modal
      onClose={onClose}
      title={quote ? "Edit reflection" : "Add reflection"}
    >
      <Eyebrow>WORDS WORTH KEEPING</Eyebrow>
      <h2>
        {quote ? "A little more considered." : "An idea, in a few words."}
      </h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await api("/api/admin/quotes" + (quote ? "/" + quote.id : ""), {
              method: quote ? "PUT" : "POST",
              body: form,
            });
            onSave();
            onClose();
          } catch (e) {
            setError(e.message);
            setBusy(false);
          }
        }}
      >
        <Field label="The quote (without quotation marks)">
          <textarea
            value={form.text}
            onChange={(e) => change("text", e.target.value)}
            required
            minLength={10}
            maxLength={1000}
            rows={4}
          />
        </Field>
        <Field
          label="Author"
          value={form.author}
          onChange={(e) => change("author", e.target.value)}
          required
          minLength={2}
          maxLength={100}
        />
        <Field label="Topic">
          <select
            value={form.category}
            onChange={(e) => change("category", e.target.value)}
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field
          label="Source & translation"
          value={form.source}
          onChange={(e) => change("source", e.target.value)}
          required
          minLength={5}
          maxLength={400}
          hint="Include the original work and translator. Label original studio reflections clearly."
        />
        <FormError error={error} />
        <Button type="submit" loading={busy} className="full-width">
          Save reflection <Check size={16} />
        </Button>
      </form>
    </Modal>
  );
}
function ProductEditor({ product: p, onSave, onClose }) {
  const [usd, setUsd] = useState(p.price_usd / 100),
    [pkr, setPkr] = useState(p.price_pkr / 100),
    [active, setActive] = useState(!!p.active),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <Modal onClose={onClose} title="Edit product pricing">
      <Eyebrow>{p.tier.toUpperCase()} EDITION / CATALOG SETTINGS</Eyebrow>
      <h2>A thoughtful offer.</h2>
      <p>{p.name}</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await api("/api/admin/products/" + p.id, {
              method: "PATCH",
              body: {
                price_usd: Math.round(Number(usd) * 100),
                price_pkr: Math.round(Number(pkr) * 100),
                active: active ? 1 : 0,
              },
            });
            onSave();
            onClose();
          } catch (e) {
            setError(e.message);
            setBusy(false);
          }
        }}
      >
        <div className="form-grid">
          <Field
            label="USD price"
            type="number"
            min={1}
            max={10000}
            step="0.01"
            value={usd}
            onChange={(e) => setUsd(e.target.value)}
            required
          />
          <Field
            label="PKR price"
            type="number"
            min={1}
            max={1000000}
            step="1"
            value={pkr}
            onChange={(e) => setPkr(e.target.value)}
            required
          />
        </div>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          <span>Show this edition in the store</span>
        </label>
        <p className="small muted">
          Prices are independent, not a live exchange-rate conversion. Existing
          orders keep their original price.
        </p>
        <FormError error={error} />
        <Button loading={busy} type="submit" className="full-width">
          Save catalog settings <Check size={16} />
        </Button>
      </form>
    </Modal>
  );
}
function OrdersTable({ orders, reverse }) {
  return orders.length ? (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Order / date</th>
            <th>Customer</th>
            <th>Edition</th>
            <th>Amount</th>
            <th>Status</th>
            {reverse && <th>Action</th>}
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>
                <strong>{o.id}</strong>
                <small>{date(o.created_at, true)}</small>
              </td>
              <td>
                {o.customer}
                {o.email && <small>{o.email}</small>}
              </td>
              <td>{o.tier}</td>
              <td className="table-money">{money(o.total, o.currency)}</td>
              <td>
                <Status value={o.status} />
              </td>
              {reverse && (
                <td>
                  {o.status === "paid_demo" && (
                    <button
                      className="icon-button"
                      aria-label={"Reverse demo order " + o.id}
                      title="Reverse demo order"
                      onClick={() => reverse(o)}
                    >
                      <RefreshCcw size={16} />
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <EmptyState
      icon={<ShoppingBag size={28} />}
      title="A little room for your first order."
      text="Complete a demo checkout in the store to see the order and download access here."
    />
  );
}
function ActivityList({ activity }) {
  return activity.length ? (
    <div className="activity-list">
      {activity.map((a) => (
        <div key={a.id}>
          <span className="activity-dot" />
          <div>
            <strong>
              {a.action.replaceAll(".", " · ").replaceAll("_", " ")}
            </strong>
            <p>
              {a.name || "System"}
              {a.detail ? " — " + a.detail : ""}
            </p>
          </div>
          <time>
            {date(a.created_at, true)}
            <small>
              {new Date(
                a.created_at.replace(" ", "T") + "Z",
              ).toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </small>
          </time>
        </div>
      ))}
    </div>
  ) : (
    <EmptyState
      icon={<Activity size={27} />}
      title="Nothing to report. A calm beginning."
      text="Account, content, and order activity will be recorded here."
    />
  );
}
function AdminInner() {
  const [params, setParams] = useSearchParams();
  const tab = tabs.some((t) => t[0] === params.get("tab"))
    ? params.get("tab")
    : "overview";
  const { data, loading, error, reload } = useData("/api/admin/" + tab);
  const { toast, demoMode } = useApp();
  const [search, setSearch] = useState(""),
    [editor, setEditor] = useState(null),
    [quoteEditor, setQuoteEditor] = useState(null),
    [productEditor, setProductEditor] = useState(null),
    [confirm, setConfirm] = useState(null);
  const setTab = (t) => {
    setSearch("");
    setParams({ tab: t });
  };
  const saved = (message = "Your changes are saved in the vault.") => {
    toast(message);
    reload();
  };
  const filtered = (items, fields) =>
    items?.filter((i) =>
      fields.some((f) =>
        String(i[f] || "")
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    ) || [];
  const heading = {
    overview: [
      "A thoughtful overview.",
      "The people, ideas, and tools making the vault grow.",
    ],
    articles: [
      "Good ideas start here.",
      "Write, refine, and share something genuinely useful.",
    ],
    quotes: [
      "Words worth keeping.",
      "A considered collection. Clear sources. Timeless perspectives.",
    ],
    products: [
      "Tools with a purpose.",
      "Manage your planner editions and independent USD / PKR prices.",
    ],
    orders: [
      "Every small beginning.",
      "Track orders and the tools that have found a home.",
    ],
    inbox: [
      "A place for conversations.",
      "Contact messages and Reflection ideas, privately received.",
    ],
    subscribers: [
      "A thoughtful little community.",
      "People who have made a little room in their inbox.",
    ],
    activity: [
      "A clear record of care.",
      "Account, content, and order events from the database.",
    ],
  }[tab];
  return (
    <StudioLayout tab={tab} setTab={setTab} tabs={tabs}>
      <div className="workspace-topline">
        <span>
          THE VAULT STUDIO <ChevronRight size={12} />{" "}
          {tabs.find((t) => t[0] === tab)?.[2]}
        </span>
        <span className="database-indicator">
          <span /> SQLite database connected
        </span>
      </div>
      <div className="workspace-heading">
        <div>
          <Eyebrow>BEHIND THE SCENES, WITH INTENTION</Eyebrow>
          <h1>{heading[0]}</h1>
          <p>{heading[1]}</p>
        </div>
        {tab === "articles" ? (
          <Button onClick={() => setEditor({ new: true })}>
            <Plus size={16} /> New article
          </Button>
        ) : tab === "quotes" ? (
          <Button onClick={() => setQuoteEditor({ new: true })}>
            <Plus size={16} /> Add reflection
          </Button>
        ) : tab === "subscribers" ? (
          <a
            className="button button-secondary"
            href="/api/admin/subscribers/export"
            download
          >
            <Download size={16} /> Export active subscribers
          </a>
        ) : (
          <Link className="button button-secondary" to="/">
            View website <ArrowUpRight size={16} />
          </Link>
        )}
      </div>
      {demoMode && (
        <div className="demo-banner">
          <Info size={16} />
          <span>
            Working studio preview. Changes are saved to SQLite and appear on
            the website. Demo orders do not collect real payments.
          </span>
        </div>
      )}
      {loading && !(tab === "inbox" && data?.messages) ? (
        <Loading />
      ) : error ? (
        <ErrorState message={error} retry={reload} />
      ) : (
        data && (
          <>
            {tab === "overview" && (
              <>
                <div className="dashboard-stat-grid">
                  {[
                    [
                      Users,
                      "Vault members",
                      data.stats.members,
                      "Registered member accounts",
                    ],
                    [
                      BookOpen,
                      "Published ideas",
                      data.stats.articles,
                      "Ready in the knowledge hub",
                    ],
                    [
                      ShoppingBag,
                      "Completed orders",
                      data.stats.orders,
                      "Includes demo purchases",
                    ],
                    [
                      Mail,
                      "Thoughtful subscribers",
                      data.stats.subscribers,
                      "Active newsletter subscriptions",
                    ],
                  ].map(([Icon, label, value, note]) => (
                    <div className="dashboard-stat" key={label}>
                      <span>
                        {label}
                        <Icon size={18} />
                      </span>
                      <strong>{value}</strong>
                      <small>{note}</small>
                    </div>
                  ))}
                </div>
                <div className="admin-overview-grid">
                  <section className="workspace-card revenue-card">
                    <Eyebrow>THE BUSINESS, IN PERSPECTIVE</Eyebrow>
                    <h3>
                      {demoMode ? "Demo order value" : "Completed order value"}
                    </h3>
                    <div className="revenue-values">
                      {["USD", "PKR"].map((c) => (
                        <div key={c}>
                          <span>{c}</span>
                          <strong>
                            {money(
                              data.revenue.find((r) => r.currency === c)
                                ?.total || 0,
                              c,
                            )}
                          </strong>
                        </div>
                      ))}
                    </div>
                    <p>
                      Currencies are kept separate. Reversed orders are
                      excluded.
                    </p>
                    <button
                      className="text-button"
                      onClick={() => setTab("orders")}
                    >
                      Explore the order book <ArrowRight size={16} />
                    </button>
                  </section>
                  <section className="workspace-card studio-quick-actions">
                    <Eyebrow>A LITTLE PROGRESS TODAY</Eyebrow>
                    <h3>Make something useful.</h3>
                    <button
                      onClick={() => {
                        setTab("articles");
                        setEditor({ new: true });
                      }}
                    >
                      <span>
                        <BookOpen size={19} /> Write a new article
                      </span>
                      <ArrowUpRight size={17} />
                    </button>
                    <button onClick={() => setTab("products")}>
                      <span>
                        <ShoppingBag size={19} /> Review digital tools
                      </span>
                      <ArrowUpRight size={17} />
                    </button>
                    <button onClick={() => setTab("subscribers")}>
                      <span>
                        <Mail size={19} /> Check in on your community
                      </span>
                      <ArrowUpRight size={17} />
                    </button>
                  </section>
                </div>
                <section className="workspace-card">
                  <div className="workspace-card-heading">
                    <h3>Recent orders</h3>
                    <button
                      className="text-button"
                      onClick={() => setTab("orders")}
                    >
                      View all <ArrowRight size={15} />
                    </button>
                  </div>
                  <OrdersTable orders={data.recentOrders} />
                </section>
                <section className="workspace-card">
                  <div className="workspace-card-heading">
                    <h3>A little behind the scenes</h3>
                    <button
                      className="text-button"
                      onClick={() => setTab("activity")}
                    >
                      Full activity log <ArrowRight size={15} />
                    </button>
                  </div>
                  <ActivityList activity={data.activity.slice(0, 5)} />
                </section>
              </>
            )}
            {["articles", "quotes", "orders", "subscribers"].includes(tab) && (
              <div className="admin-list-toolbar">
                <div className="search-input">
                  <Search size={17} />
                  <input
                    placeholder={
                      "Search " +
                      (tab === "subscribers" ? "email addresses" : tab) +
                      "…"
                    }
                    aria-label={"Search " + tab}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {search && (
                    <button
                      className="icon-button"
                      aria-label="Clear filter"
                      onClick={() => setSearch("")}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                <span className="small muted">
                  {data[tab]?.length || 0}{" "}
                  {tab === "articles"
                    ? "ideas"
                    : tab === "quotes"
                      ? "reflections"
                      : tab}{" "}
                  in your database
                </span>
              </div>
            )}
            {tab === "articles" && (
              <section className="workspace-card admin-table-card">
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Article</th>
                        <th>Topic</th>
                        <th>Status</th>
                        <th>Published</th>
                        <th>Manage</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered(data.articles, ["title", "category"]).map(
                        (a) => (
                          <tr key={a.id}>
                            <td>
                              <div className="table-article">
                                <img src={a.image} alt="" />
                                <div>
                                  <strong>{a.title}</strong>
                                  <small>
                                    {a.duration} min read{" "}
                                    {a.featured ? "· Featured" : ""}
                                  </small>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="table-topic">{a.category}</span>
                            </td>
                            <td>
                              <Status value={a.status} />
                            </td>
                            <td>{date(a.published_at, true)}</td>
                            <td>
                              <div className="table-actions">
                                {a.status === "published" && (
                                  <Link
                                    className="icon-button"
                                    to={"/knowledge/" + a.slug}
                                    title="View article"
                                    aria-label={"View " + a.title}
                                  >
                                    <ExternalLink size={15} />
                                  </Link>
                                )}
                                <button
                                  className="icon-button"
                                  onClick={() => setEditor(a)}
                                  title="Edit article"
                                  aria-label={"Edit " + a.title}
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  className="icon-button danger"
                                  onClick={() =>
                                    setConfirm({
                                      title: "Remove this idea?",
                                      text:
                                        "“" +
                                        a.title +
                                        "” will be permanently removed, along with its bookmarks and reading-history entries. This cannot be undone.",
                                      label: "Delete article",
                                      action: async () => {
                                        await api(
                                          "/api/admin/articles/" + a.id,
                                          { method: "DELETE" },
                                        );
                                        saved("Article removed.");
                                      },
                                    })
                                  }
                                  title="Delete article"
                                  aria-label={"Delete " + a.title}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ),
                      )}
                    </tbody>
                  </table>
                </div>
                {!filtered(data.articles, ["title", "category"]).length && (
                  <EmptyState
                    title="No matching ideas."
                    text="Try a different search, or make a little room for a new article."
                  />
                )}
              </section>
            )}
            {tab === "quotes" && (
              <div className="admin-quotes-grid">
                {filtered(data.quotes, ["text", "author", "category"]).map(
                  (q) => (
                    <section className="workspace-card admin-quote" key={q.id}>
                      <Eyebrow>{q.category}</Eyebrow>
                      <blockquote>“{q.text}”</blockquote>
                      <strong>— {q.author}</strong>
                      <p>{q.source}</p>
                      <div className="admin-quote-actions">
                        <button
                          className="text-button"
                          onClick={() => setQuoteEditor(q)}
                        >
                          <Pencil size={14} /> Edit reflection
                        </button>
                        <button
                          className="icon-button danger"
                          aria-label={"Delete quote by " + q.author}
                          onClick={() =>
                            setConfirm({
                              title: "Remove this reflection?",
                              text: "This quote and its saved bookmarks will be permanently removed from the vault.",
                              label: "Delete reflection",
                              action: async () => {
                                await api("/api/admin/quotes/" + q.id, {
                                  method: "DELETE",
                                });
                                saved("Reflection removed.");
                              },
                            })
                          }
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </section>
                  ),
                )}
                {!filtered(data.quotes, ["text", "author", "category"])
                  .length && (
                  <EmptyState
                    title="No matching reflections."
                    text="Try another word or author."
                  />
                )}
              </div>
            )}
            {tab === "products" && (
              <div className="admin-products-grid">
                {data.products.map((p) => (
                  <section className="workspace-card admin-product" key={p.id}>
                    <PlannerMockup tier={p.tier} small />
                    <div className="admin-product-copy">
                      <Eyebrow>{p.tier} EDITION</Eyebrow>
                      <h3>{p.name}</h3>
                      <div className="admin-product-prices">
                        <strong>{money(p.price_usd)}</strong>
                        <strong>{money(p.price_pkr, "PKR")}</strong>
                      </div>
                      <Status value={p.active ? "published" : "draft"} />
                      <p>
                        {p.active
                          ? "Available in the store"
                          : "Hidden from the store"}
                      </p>
                      <Button secondary onClick={() => setProductEditor(p)}>
                        <Settings2 size={15} /> Edit pricing & visibility
                      </Button>
                    </div>
                  </section>
                ))}
              </div>
            )}
            {tab === "orders" && (
              <section className="workspace-card admin-table-card">
                <OrdersTable
                  orders={filtered(data.orders, [
                    "id",
                    "customer",
                    "email",
                    "status",
                    "tier",
                  ])}
                  reverse={(o) =>
                    setConfirm({
                      title: "Reverse this demo order?",
                      text: `Order ${o.id} will be marked as reversed, and its download access revoked. No real refund will be issued.`,
                      label: "Reverse demo order",
                      action: async () => {
                        await api("/api/admin/orders/" + o.id + "/refund", {
                          method: "POST",
                        });
                        saved("Demo order reversed.");
                      },
                    })
                  }
                />
              </section>
            )}
            {tab === "inbox" && <InboxPanel data={data} reload={reload} />}
            {tab === "subscribers" && (
              <>
                <div className="newsletter-admin-note">
                  <Mail size={20} />
                  <p>
                    <strong>
                      Subscriptions are saved. Sending is a separate step.
                    </strong>{" "}
                    Export active subscribers to your consent-based email
                    platform. This preview does not send automated emails.
                  </p>
                </div>
                <section className="workspace-card admin-table-card">
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Email address</th>
                          <th>Joined</th>
                          <th>Source</th>
                          <th>Status</th>
                          <th>Manage</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered(data.subscribers, ["email"]).map((s) => (
                          <tr key={s.id}>
                            <td>
                              <strong>{s.email}</strong>
                            </td>
                            <td>{date(s.created_at, true)}</td>
                            <td>{s.source}</td>
                            <td>
                              <span
                                className={
                                  "status " +
                                  (s.active
                                    ? "status-approved"
                                    : "status-draft")
                                }
                              >
                                {s.active ? "Subscribed" : "Unsubscribed"}
                              </span>
                            </td>
                            <td>
                              {s.active ? (
                                <button
                                  className="text-button danger"
                                  onClick={() =>
                                    setConfirm({
                                      title: "Unsubscribe this address?",
                                      text:
                                        s.email +
                                        " will be removed from the active mailing list but kept in the record to respect their preference.",
                                      label: "Unsubscribe",
                                      action: async () => {
                                        await api(
                                          "/api/admin/subscribers/" + s.id,
                                          {
                                            method: "PATCH",
                                            body: { active: 0 },
                                          },
                                        );
                                        saved(
                                          "Subscriber removed from the active list.",
                                        );
                                      },
                                    })
                                  }
                                >
                                  Unsubscribe
                                </button>
                              ) : (
                                <span className="small muted">
                                  Preference respected
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {!filtered(data.subscribers, ["email"]).length && (
                    <EmptyState
                      icon={<Mail size={28} />}
                      title="A little space for a good community."
                      text="Newsletter signups from the website will appear here."
                    />
                  )}
                </section>
              </>
            )}
            {tab === "activity" && (
              <section className="workspace-card">
                <div className="workspace-card-heading">
                  <h3>Recent activity</h3>
                  <button className="text-button" onClick={reload}>
                    <RefreshCcw size={14} /> Refresh
                  </button>
                </div>
                <ActivityList activity={data.activity} />
                <div className="dashboard-tip">
                  <ShieldCheck size={16} />
                  <p>
                    The latest 200 events are shown. The full activity history
                    is retained in the SQLite database.
                  </p>
                </div>
              </section>
            )}
          </>
        )
      )}
      <div className="workspace-bottom-note">
        <Database size={13} /> Database-backed, thoughtfully managed.{" "}
        <span>NFYNYTY VAULT STUDIO</span>
      </div>
      {editor && (
        <ArticleEditor
          article={editor.new ? null : editor}
          onClose={() => setEditor(null)}
          onSave={() => saved()}
        />
      )}
      {quoteEditor && (
        <QuoteEditor
          quote={quoteEditor.new ? null : quoteEditor}
          onClose={() => setQuoteEditor(null)}
          onSave={() => saved()}
        />
      )}
      {productEditor && (
        <ProductEditor
          product={productEditor}
          onClose={() => setProductEditor(null)}
          onSave={() => saved()}
        />
      )}
      {confirm && (
        <ConfirmModal
          title={confirm.title}
          text={confirm.text}
          label={confirm.label}
          onConfirm={confirm.action}
          onClose={() => setConfirm(null)}
        />
      )}
    </StudioLayout>
  );
}
export function Admin() {
  const { user } = useApp();
  return (
    <RequireAccount title="A little behind the scenes.">
      {user?.role === "admin" ? (
        <AdminInner />
      ) : (
        <div className="container section">
          <EmptyState
            icon={<ShieldCheck size={32} />}
            title="This part belongs to the studio."
            text="You’ll need an administrator account to manage the vault."
          >
            <Button to="/vault" secondary arrow>
              Return to my vault
            </Button>
          </EmptyState>
        </div>
      )}
    </RequireAccount>
  );
}
