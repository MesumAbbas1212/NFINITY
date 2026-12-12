import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Clock,
  ArrowUpRight,
  ArrowRight,
  Search,
  X,
  ChevronDown,
  ChevronRight,
  BookOpen,
  Bookmark,
  Copy,
  Check,
  Quote,
  Shuffle,
  Sprout,
  Link as LinkIcon,
  CheckCircle2,
  Printer,
  ArrowLeft,
  Filter,
} from "lucide-react";
import {
  Eyebrow,
  Button,
  TextLink,
  SaveButton,
  useData,
  useApp,
  useDebounced,
  Loading,
  ErrorState,
  EmptyState,
  api,
  date,
  copyText,
  Mark,
} from "../lib";
import { Newsletter } from "./Home";
export const categories = [
  "Discipline",
  "Focus",
  "Consistency",
  "Peaceful Productivity",
];
const categoryClass = (c) =>
  c === "Peaceful Productivity" ? "peaceful-productivity" : c.toLowerCase();
export function ArticleCard({ article: a }) {
  return (
    <article className="article-card">
      <Link
        className="article-image-link"
        to={"/knowledge/" + a.slug}
        tabIndex={-1}
        aria-hidden="true"
      >
        <img
          src={a.image}
          alt={
            a.category === "Peaceful Productivity"
              ? "A quiet scene for thoughtful reflection"
              : "A calm, uncluttered space to begin"
          }
          loading="lazy"
        />
        <span className="article-image-arrow">
          <ArrowUpRight size={19} />
        </span>
      </Link>
      <div className="article-meta">
        <span className={"category-label " + categoryClass(a.category)}>
          {a.category}
        </span>
        <span>
          <Clock size={12} />
          {a.duration} min read
        </span>
      </div>
      <h3>
        <Link to={"/knowledge/" + a.slug}>{a.title}</Link>
      </h3>
      <p>{a.excerpt}</p>
      <div className="article-card-footer">
        <Link to={"/knowledge/" + a.slug}>
          Read the article <ArrowRight size={15} />
        </Link>
        <SaveButton id={a.id} />
      </div>
    </article>
  );
}
function FilterTabs({ selected, onSelect, allLabel = "All ideas" }) {
  return (
    <div className="filter-tabs" aria-label="Filter by topic">
      {["", ...categories].map((c) => (
        <button
          key={c}
          onClick={() => onSelect(c)}
          className={selected === c ? "active" : ""}
          aria-pressed={selected === c}
        >
          {c || allLabel}
        </button>
      ))}
    </div>
  );
}
export function Knowledge() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "",
    query = params.get("q") || "",
    sort = params.get("sort") || "newest";
  const q = useDebounced(query);
  const { data, loading, error, reload } = useData(
    `/api/articles?category=${encodeURIComponent(category)}&q=${encodeURIComponent(q)}&sort=${sort}`,
  );
  const update = (key, val) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        if (val) next.set(key, val);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  const featured =
    !category && !q && sort === "newest" ? data?.articles[0] : null;
  return (
    <>
      <section className="page-intro knowledge-intro">
        <div className="container">
          <Eyebrow icon>THE KNOWLEDGE HUB</Eyebrow>
          <h1>
            Clearer thinking.
            <br />
            <em>More intentional living.</em>
          </h1>
          <p>
            Thoughtful ideas you can put into practice. Explore at your own
            pace,
            <br className="desktop-break" /> take what you need, and begin where
            you are.
          </p>
          <div className="intro-footnote">
            <BookOpen size={14} /> Always free to read. Always something to take
            with you.
          </div>
        </div>
      </section>
      <section className="container library-section">
        <div className="library-toolbar">
          <FilterTabs
            selected={category}
            onSelect={(v) => update("category", v)}
          />
          <div className="search-input">
            <Search size={17} />
            <input
              placeholder="Find a little clarity…"
              value={query}
              onChange={(e) => update("q", e.target.value)}
              aria-label="Search articles"
            />
            {query && (
              <button
                onClick={() => update("q", "")}
                className="icon-button"
                aria-label="Clear article search"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} retry={reload} />
        ) : (
          <>
            {featured && (
              <Link
                to={"/knowledge/" + featured.slug}
                className="featured-article"
              >
                <div className="featured-article-image">
                  <img
                    src={featured.image}
                    alt="A notebook and a cup of coffee in soft morning sunlight"
                  />
                  <span className="image-badge">
                    <Sprout size={13} /> A GOOD PLACE TO BEGIN
                  </span>
                </div>
                <div className="featured-article-copy">
                  <div className="article-meta">
                    <span className="category-label">{featured.category}</span>
                    <span>
                      <Clock size={12} />
                      {featured.duration} min read
                    </span>
                  </div>
                  <h2>{featured.title}</h2>
                  <p>{featured.excerpt}</p>
                  <span className="text-link">
                    Take the first step <ArrowRight size={18} />
                  </span>
                </div>
              </Link>
            )}
            <div className="results-heading">
              <span>
                {q
                  ? `Results for “${q}”`
                  : category || "The latest from the vault"}{" "}
                <span className="result-count">{data?.total || 0}</span>
              </span>
              <label>
                Sort by{" "}
                <select
                  aria-label="Sort articles"
                  value={sort}
                  onChange={(e) => update("sort", e.target.value)}
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                </select>
                <ChevronDown size={13} />
              </label>
            </div>
            {data?.articles.length ? (
              <div className="article-grid library-grid">
                {data.articles
                  .filter((a) => a.id !== featured?.id)
                  .map((a) => (
                    <ArticleCard key={a.id} article={a} />
                  ))}
              </div>
            ) : (
              <EmptyState
                icon={<Search size={30} />}
                title="A little too specific, perhaps."
                text="Try another word or explore all our ideas. There’s more than one way to find a useful starting point."
              >
                <Button secondary onClick={() => setParams({})}>
                  Explore all ideas <ArrowRight size={16} />
                </Button>
              </EmptyState>
            )}
          </>
        )}
      </section>
      <div className="container library-bottom">
        <Sprout size={20} />
        <span>
          You don’t need to read everything. Just find the next idea that helps.
        </span>
      </div>
      <Newsletter compact />
    </>
  );
}
const headingId = (t) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replaceAll(" ", "-");
export function ArticleBody({ content }) {
  return (
    <>
      {content.split(/\n\s*\n/).map((block, i) => {
        if (block.startsWith("## ")) {
          const text = block.slice(3);
          return (
            <h2 id={headingId(text)} key={i}>
              {text}
            </h2>
          );
        }
        if (block.startsWith("> "))
          return (
            <blockquote key={i}>
              <Quote size={24} strokeWidth={1.2} />
              <p>{block.slice(2)}</p>
            </blockquote>
          );
        if (block.startsWith("- "))
          return (
            <ul key={i}>
              {block.split("\n").map((s, j) => (
                <li key={j}>{s.replace(/^- /, "")}</li>
              ))}
            </ul>
          );
        return <p key={i}>{block}</p>;
      })}
    </>
  );
}
export function Article() {
  const { slug } = useParams();
  const { data, loading, error, reload, setData } = useData(
    "/api/articles/" + slug,
  );
  const { user, openAuth, toast } = useApp();
  const [busy, setBusy] = useState(false),
    [progress, setProgress] = useState(0);
  useEffect(() => {
    if (data?.article) {
      document.title = data.article.title + " — NFYNYTY VAULT";
    }
  }, [data]);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const element = document.querySelector(
        "[data-quiet-current] .article-body",
      );
      if (!element) return;
      const bounds = element.getBoundingClientRect();
      const distance = Math.max(1, bounds.height - window.innerHeight + 250);
      setProgress(
        Math.max(0, Math.min(100, ((-bounds.top + 150) / distance) * 100)),
      );
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  const complete = async () => {
    if (!user) {
      openAuth("/knowledge/" + slug, "Make a little note of your progress.");
      return;
    }
    setBusy(true);
    try {
      await api(`/api/articles/${data.article.id}/complete`, {
        method: "POST",
      });
      setData({ ...data, completed: true });
      toast("One more idea to take into your day. Marked as read.");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };
  if (loading) return <Loading />;
  if (error)
    return (
      <div className="container section">
        <ErrorState message={error} retry={reload} />
        <Button to="/knowledge" secondary>
          Back to the knowledge hub
        </Button>
      </div>
    );
  const a = data.article;
  const headings = a.content
    .split("\n")
    .filter((s) => s.startsWith("## "))
    .map((s) => s.slice(3));
  return (
    <>
      {createPortal(
        <div
          className="reading-progress"
          aria-hidden="true"
          style={{ transform: `scaleX(${progress / 100})` }}
        />,
        document.body,
      )}
      <article className="container article-detail">
        <nav className="breadcrumb">
          <Link to="/knowledge">Knowledge Hub</Link>
          <ChevronRight size={12} />
          <Link to={"/knowledge?category=" + encodeURIComponent(a.category)}>
            {a.category}
          </Link>
        </nav>
        <header className="article-detail-heading">
          <Eyebrow>{a.category} / A NOTE FROM THE VAULT</Eyebrow>
          <h1>{a.title}</h1>
          <p className="article-deck">{a.excerpt}</p>
          <div className="article-byline">
            <div className="author-mark">
              <Mark size={28} />
            </div>
            <div>
              <strong>The NFYNYTY Studio</strong>
              <span>
                {date(a.published_at)} <span>·</span> {a.duration} min read
              </span>
            </div>
            <div className="article-actions">
              <SaveButton id={a.id} />
              <button
                className="icon-button"
                title="Copy article link"
                aria-label="Copy article link"
                onClick={async () => {
                  try {
                    await copyText(window.location.href);
                    toast("Article link copied. Share a little clarity.");
                  } catch (e) {
                    toast(e.message, "error");
                  }
                }}
              >
                <LinkIcon size={18} />
              </button>
              <button
                className="icon-button"
                title="Print article"
                aria-label="Print article"
                onClick={() => window.print()}
              >
                <Printer size={18} />
              </button>
            </div>
          </div>
        </header>
        <img
          className="article-cover"
          src={a.image}
          alt="A quiet scene to accompany your reading"
        />
        <div className="reading-layout">
          <aside className="article-contents">
            <span className="small-label">A LITTLE GUIDE</span>
            <nav>
              {headings.map((h, i) => (
                <a key={h} href={"#" + headingId(h)}>
                  <span>0{i + 1}</span>
                  {h}
                </a>
              ))}
            </nav>
            <div className="reading-reminder">
              <Sprout size={24} strokeWidth={1.2} />
              <p>
                Read slowly.
                <br />
                Let something stay.
              </p>
            </div>
          </aside>
          <div className="article-body">
            <ArticleBody content={a.content} />
            <div className="article-takeaway">
              <Eyebrow icon>LEARN. REFLECT. APPLY.</Eyebrow>
              <h3>What’s one small thing you’ll try?</h3>
              <p>
                You don’t need to change everything. Let one useful idea become
                one real action.
              </p>
              <Button
                secondary
                loading={busy}
                disabled={data.completed}
                onClick={complete}
              >
                {data.completed ? (
                  <>
                    <CheckCircle2 size={17} /> Added to your reading journey
                  </>
                ) : (
                  <>
                    <Check size={17} /> Mark as read
                  </>
                )}
              </Button>
            </div>
            <div className="article-signoff">
              <Mark size={35} />
              <div>
                <strong>Thoughtfully written by the NFYNYTY Studio.</strong>
                <p>
                  Practical perspectives for a little more intentional living.
                  General educational content, not personal or clinical advice.
                </p>
              </div>
            </div>
          </div>
        </div>
      </article>
      <section className="container section related-section">
        <div className="section-heading">
          <div>
            <Eyebrow>KEEP THE GOOD THOUGHTS GOING</Eyebrow>
            <h2>
              Something else <em>to sit with.</em>
            </h2>
          </div>
          <TextLink to="/knowledge">Back to the hub</TextLink>
        </div>
        <div className="article-grid">
          {data.related.map((a) => (
            <ArticleCard article={a} key={a.id} />
          ))}
        </div>
      </section>
    </>
  );
}
export function QuoteCard({ quote: q, index = 0 }) {
  const { toast } = useApp();
  return (
    <article
      className={`quote-card ${index % 6 === 1 ? "quote-card-dark" : ""}`}
    >
      <div className="quote-card-top">
        <span>{q.category}</span>
        <Quote size={22} strokeWidth={1.1} />
      </div>
      <blockquote>“{q.text}”</blockquote>
      <div className="quote-attribution">
        <span className="author-dash" />
        <strong>{q.author}</strong>
      </div>
      <p className="quote-source">{q.source}</p>
      <div className="quote-card-footer">
        <span>WORDS WORTH KEEPING</span>
        <div>
          <button
            className="icon-button"
            title="Copy quote"
            aria-label="Copy quote"
            onClick={async () => {
              try {
                await copyText(
                  `“${q.text}”\n— ${q.author}\n${q.source}\n\nFound in NFYNYTY VAULT`,
                );
                toast("Quote copied. Pass a little perspective along.");
              } catch (e) {
                toast(e.message, "error");
              }
            }}
          >
            <Copy size={16} />
          </button>
          <SaveButton type="quote" id={q.id} />
        </div>
      </div>
    </article>
  );
}
export function Quotes() {
  const [params, setParams] = useSearchParams();
  const category = params.get("category") || "",
    query = params.get("q") || "";
  const q = useDebounced(query);
  const { data, loading, error, reload } = useData(
    "/api/quotes?category=" +
      encodeURIComponent(category) +
      "&q=" +
      encodeURIComponent(q),
  );
  const [random, setRandom] = useState(0);
  const update = (k, v) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        if (v) n.set(k, v);
        else n.delete(k);
        return n;
      },
      { replace: true },
    );
  const featured = data?.quotes[random % (data?.quotes.length || 1)];
  return (
    <>
      <section className="page-intro quotes-intro">
        <div className="container">
          <Eyebrow icon>THE QUOTES LIBRARY</Eyebrow>
          <h1>
            A few words.
            <br />
            <em>A different perspective.</em>
          </h1>
          <p>
            Timeless wisdom and quiet reflections. A collection of words
            <br className="desktop-break" /> to return to when you need a little
            direction.
          </p>
        </div>
      </section>
      <section className="container library-section quotes-section">
        {featured && (
          <div className="quote-feature">
            <div className="quote-feature-decoration" />
            <div className="quote-feature-head">
              <Eyebrow>A MOMENT TO PAUSE</Eyebrow>
              <button
                onClick={() => setRandom((n) => n + 1)}
                className="shuffle-button"
              >
                <Shuffle size={15} /> Another perspective
              </button>
            </div>
            <blockquote>“{featured.text}”</blockquote>
            <div className="quote-feature-bottom">
              <span>— {featured.author}</span>
              <SaveButton type="quote" id={featured.id} />
            </div>
          </div>
        )}
        <div className="library-toolbar">
          <FilterTabs
            selected={category}
            onSelect={(v) => update("category", v)}
            allLabel="All reflections"
          />
          <div className="search-input">
            <Search size={17} />
            <input
              aria-label="Search quotes or authors"
              placeholder="A word, an author, an idea…"
              value={query}
              onChange={(e) => update("q", e.target.value)}
            />
            {query && (
              <button
                className="icon-button"
                aria-label="Clear quote search"
                onClick={() => update("q", "")}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
        <div className="results-heading">
          <span>
            {category || "Words to come back to"}{" "}
            <span className="result-count">{data?.quotes.length || 0}</span>
          </span>
          <span className="muted small">
            Save what stays with you. Share what might help.
          </span>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorState message={error} retry={reload} />
        ) : data?.quotes.length ? (
          <div className="quotes-grid">
            {data.quotes.map((quote, i) => (
              <QuoteCard key={quote.id} quote={quote} index={i} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="The right words are still out there."
            text="Try a different word or author, or browse the whole collection."
          >
            <Button secondary onClick={() => setParams({})}>
              Explore all reflections
            </Button>
          </EmptyState>
        )}
        <div className="quotes-editorial-note">
          <BookOpen size={18} />
          <p>
            Classic texts can read differently across translations. Sources are
            included for context; studio reflections are original to NFYNYTY
            VAULT.
          </p>
        </div>
      </section>
      <Newsletter compact />
    </>
  );
}
