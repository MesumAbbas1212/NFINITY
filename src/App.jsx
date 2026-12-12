import React, { useState, useEffect, useRef } from "react";
import {
  Routes,
  Route,
  Link,
  NavLink,
  useLocation,
  useNavigate,
  Navigate,
  useParams,
} from "react-router-dom";
import {
  Search,
  ArrowUpRight,
  ArrowRight,
  Menu,
  X,
  ChevronDown,
  User,
  Bookmark,
  LogOut,
  LayoutDashboard,
  Leaf,
  Shield,
  SlidersHorizontal,
  BookOpen,
  Quote,
  Command,
  Clock,
  Mail,
  Share2,
  Plus,
  Info,
  ShoppingBag,
} from "lucide-react";
import {
  Logo,
  Mark,
  Button,
  Eyebrow,
  useApp,
  useData,
  useDebounced,
  Loading,
  ErrorState,
  copyText,
} from "./lib";
import { Home, Newsletter } from "./pages/Home";
import { Knowledge, Article, Quotes } from "./pages/Library";
import { Product, OrderSuccess } from "./pages/Shop";
import { AuthModal, Vault, Settings } from "./pages/Account";
import { About } from "./pages/About";
import { Cart } from "./pages/Cart";
import { useCart } from "./cart/CartContext";
import { Reflection, Contact, FAQPage, NewsletterPage } from "./pages/Connect";
import { Admin } from "./pages/Admin";
import { Legal, Unsubscribe, NotFound } from "./pages/Legal";
import { Modal } from "./lib";
import { QuietRoutes } from "./motion/QuietRoutes";
import { motionAllowed } from "./motion/preferences";

const navigation = [
  ["/", "Home"],
  ["/products", "Products"],
  ["/about", "About"],
  ["/reflection", "Reflection"],
  ["/contact", "Contact"],
  ["/faq", "FAQ"],
];
function Header({ onSearch }) {
  const { user, openAuth, logout } = useApp();
  const { count } = useCart();
  const [mobile, setMobile] = useState(false),
    [account, setAccount] = useState(false);
  const location = useLocation(),
    navigate = useNavigate();
  const menuRef = useRef(null);
  useEffect(() => {
    setMobile(false);
    setAccount(false);
  }, [location.pathname]);
  useEffect(() => {
    const fn = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target))
        setAccount(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);
  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Logo />
          <nav className="desktop-nav" aria-label="Main navigation">
            {navigation.map(([url, title]) => (
              <NavLink
                key={url}
                to={url}
                end={url === "/"}
                className={({ isActive }) => (isActive ? "active" : "")}
              >
                {title}
              </NavLink>
            ))}
          </nav>
          <div className="header-motto">
            Purpose Beyond Categories.
            <br />
            Ideas Into Solutions.
          </div>
          <div className="header-actions">
            <button
              className="icon-button search-toggle"
              aria-label="Search the vault"
              title="Search the vault (⌘K)"
              onClick={onSearch}
            >
              <Search size={20} strokeWidth={1.6} />
            </button>
            <span className="header-separator" />
            <Link
              className="icon-button cart-toggle"
              to="/cart"
              aria-label={`View cart, ${count} ${count === 1 ? "item" : "items"}`}
              title="Your cart"
            >
              <ShoppingBag size={18} strokeWidth={1.5} />
              {count > 0 && (
                <span className="cart-count" aria-hidden="true">
                  {count}
                </span>
              )}
            </Link>
            {user ? (
              <div className="account-menu" ref={menuRef}>
                <button
                  className="user-toggle"
                  onClick={() => setAccount(!account)}
                  aria-expanded={account}
                  aria-label="Open account menu"
                >
                  <span className="avatar">{user.name.slice(0, 1)}</span>
                  <ChevronDown size={13} />
                </button>
                {account && (
                  <div className="account-dropdown">
                    <div className="account-menu-heading">
                      <strong>{user.name}</strong>
                      <small>{user.email}</small>
                    </div>
                    <Link to="/vault">
                      <Bookmark size={16} /> My vault
                    </Link>
                    {user.role === "admin" && (
                      <Link to="/admin">
                        <LayoutDashboard size={16} /> Studio admin
                      </Link>
                    )}
                    <Link to="/settings">
                      <SlidersHorizontal size={16} /> Account settings
                    </Link>
                    <button
                      onClick={async () => {
                        await logout();
                        setAccount(false);
                        navigate("/");
                      }}
                    >
                      <LogOut size={16} /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                className="sign-in icon-button"
                aria-label="Sign in"
                title="Your personal vault"
                onClick={() => openAuth()}
              >
                <User size={19} strokeWidth={1.5} />
              </button>
            )}
            <button
              className="icon-button mobile-toggle"
              aria-label={mobile ? "Close navigation" : "Open navigation"}
              aria-expanded={mobile}
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>
        {mobile && (
          <nav className="mobile-nav" aria-label="Mobile navigation">
            {navigation.map(([url, title]) => (
              <NavLink key={url} end={url === "/"} to={url}>
                {title}
                <ArrowUpRight size={16} />
              </NavLink>
            ))}
          </nav>
        )}
      </header>
    </>
  );
}
function Footer({ onSearch }) {
  const { toast } = useApp();
  const share = async () => {
    try {
      if (navigator.share)
        await navigator.share({
          title: "NFYNYTY VAULT — Purpose Beyond Categories.",
          url: window.location.origin,
        });
      else {
        await copyText(window.location.origin);
        toast("The vault link is copied.");
      }
    } catch (e) {
      if (e.name !== "AbortError")
        toast("Sharing is not available in this browser.", "error");
    }
  };
  return (
    <footer className="site-footer reference-footer">
      <div className="container">
        <div className="reference-footer-main">
          <Logo light />
          <nav aria-label="Footer navigation">
            {navigation.map(([url, label]) => (
              <Link to={url} key={url}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="footer-motto">
            Purpose Beyond Categories.
            <br />
            Ideas Into Solutions.
          </div>
          <div className="footer-utilities">
            <button
              className="icon-button"
              onClick={onSearch}
              aria-label="Search the vault"
            >
              <Search size={15} />
            </button>
            <Link
              className="icon-button"
              to="/newsletter"
              aria-label="Newsletter"
            >
              <Mail size={15} />
            </Link>
            <button
              className="icon-button"
              onClick={share}
              aria-label="Share the vault"
            >
              <Share2 size={15} />
            </button>
            <button
              className="icon-button"
              aria-label="Back to top"
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior: motionAllowed() ? "smooth" : "instant",
                })
              }
            >
              <ArrowUpRight size={16} />
            </button>
          </div>
        </div>
        <div className="reference-footer-bottom">
          <details className="footer-resources">
            <summary>
              Explore the vault <Plus size={12} />
            </summary>
            <nav>
              <Link to="/knowledge">Knowledge Hub</Link>
              <Link to="/quotes">Quotes Library</Link>
              <Link to="/vault">Your Personal Vault</Link>
              <Link to="/cart">Your cart</Link>
              <Link to="/newsletter">Newsletter</Link>
            </nav>
          </details>
          <span>
            © {new Date().getFullYear()} NFYNYTY VAULT. All rights reserved.
          </span>
          <div className="footer-legal">
            <Link to="/legal/privacy">Privacy</Link>
            <Link to="/legal/terms">Terms</Link>
            <Link to="/legal/refunds">Refunds</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
function LegacyProductRedirect() {
  const { slug } = useParams();
  const { search } = useLocation();
  const aliases = {
    "daily-discipline-planner": "the-hard-thing-first",
    "daily-discipline-planner-premium": "the-hard-thing-first-premium",
  };
  return (
    <Navigate
      replace
      to={
        (slug ? "/products/" + (aliases[slug] || slug) : "/products") + search
      }
    />
  );
}
function SearchModal({ onClose }) {
  const [query, setQuery] = useState("");
  const q = useDebounced(query);
  const { data, loading, error } = useData(
    q.length >= 2 ? "/api/search?q=" + encodeURIComponent(q) : null,
  );
  const navigate = useNavigate();
  const input = useRef(null);
  useEffect(() => {
    const t = setTimeout(() => input.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);
  const go = (url) => {
    onClose();
    navigate(url);
  };
  return (
    <Modal
      onClose={onClose}
      title="Search the vault"
      wide
      className="search-modal"
    >
      <Eyebrow>GOOD IDEAS ARE CLOSER THAN YOU THINK</Eyebrow>
      <h2>What’s on your mind?</h2>
      <div className="search-input large">
        <Search size={22} />
        <input
          ref={input}
          placeholder="Try “focus”, “small steps”, or “planning”…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search articles, quotes, products, and FAQs"
        />
        {query && (
          <button
            className="icon-button"
            onClick={() => setQuery("")}
            aria-label="Clear search"
          >
            <X size={18} />
          </button>
        )}
      </div>
      {q.length < 2 ? (
        <div className="search-suggestions">
          <span>EXPLORE A LITTLE</span>
          <div className="filter-tabs">
            {[
              "Discipline",
              "Focus",
              "Consistency",
              "Peaceful Productivity",
            ].map((c) => (
              <button key={c} onClick={() => setQuery(c)}>
                {c}
                <ArrowUpRight size={12} />
              </button>
            ))}
          </div>
          <p>Search articles, quotes, products, and answers from the FAQ.</p>
        </div>
      ) : loading ? (
        <Loading compact />
      ) : error ? (
        <ErrorState message={error} />
      ) : (
        <div className="search-results">
          {data && Object.values(data).every((v) => !v.length) ? (
            <div className="empty-state">
              <Search size={26} />
              <h3>No ideas found just yet.</h3>
              <p>
                Try a shorter phrase, or search for discipline, focus, or
                planning.
              </p>
            </div>
          ) : (
            <>
              {data?.articles.length > 0 && (
                <>
                  <span className="small-label">FROM THE KNOWLEDGE HUB</span>
                  {data.articles.map((a) => (
                    <button
                      className="search-result"
                      key={a.id}
                      onClick={() => go("/knowledge/" + a.slug)}
                    >
                      <BookOpen size={19} />
                      <span>
                        <strong>{a.title}</strong>
                        <small>
                          {a.category} · {a.duration} min read
                        </small>
                      </span>
                      <ArrowUpRight size={17} />
                    </button>
                  ))}
                </>
              )}
              {data?.quotes.length > 0 && (
                <>
                  <span className="small-label">WORDS TO COME BACK TO</span>
                  {data.quotes.map((a) => (
                    <button
                      className="search-result"
                      key={a.id}
                      onClick={() =>
                        go("/quotes?q=" + encodeURIComponent(a.author))
                      }
                    >
                      <Quote size={19} />
                      <span>
                        <strong>“{a.text}”</strong>
                        <small>{a.author}</small>
                      </span>
                      <ArrowUpRight size={17} />
                    </button>
                  ))}
                </>
              )}
              {data?.products.length > 0 && (
                <>
                  <span className="small-label">THOUGHTFUL TOOLS</span>
                  {data.products.map((p) => (
                    <button
                      className="search-result"
                      key={p.id}
                      onClick={() => go("/products/" + p.slug)}
                    >
                      <Bookmark size={19} />
                      <span>
                        <strong>
                          {p.name} — {p.tier}
                        </strong>
                        <small>{p.tagline}</small>
                      </span>
                      <ArrowUpRight size={17} />
                    </button>
                  ))}
                </>
              )}
              {data?.faqs?.length > 0 && (
                <>
                  <span className="small-label">FROM THE FAQ</span>
                  {data.faqs.map((item) => (
                    <button
                      className="search-result"
                      key={item.id}
                      onClick={() => go("/faq#" + item.id)}
                    >
                      <Info size={19} />
                      <span>
                        <strong>{item.question}</strong>
                        <small>{item.category}</small>
                      </span>
                      <ArrowUpRight size={17} />
                    </button>
                  ))}
                </>
              )}
            </>
          )}
        </div>
      )}
      <div className="search-modal-footer">
        <span>
          <kbd>esc</kbd> to close
        </span>
        <span>Less searching. More clarity.</span>
      </div>
    </Modal>
  );
}
function PageEffects({ location }) {
  const { pathname, hash } = location;
  useEffect(() => {
    let hashTimer;
    if (hash) {
      hashTimer = setTimeout(() => {
        try {
          document
            .getElementById(decodeURIComponent(hash.slice(1)))
            ?.scrollIntoView({
              behavior: motionAllowed() ? "smooth" : "instant",
            });
        } catch {}
      }, 150);
    } else window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const titles = {
      "/": "Purpose Beyond Categories. Ideas Into Solutions.",
      "/knowledge": "The Knowledge Hub",
      "/quotes": "Words to come back to",
      "/products": "The Hard Thing First",
      "/about": "More Than Just Products",
      "/reflection": "Your Ideas Shape What’s Next",
      "/contact": "Contact NFYNYTY VAULT",
      "/faq": "Frequently asked questions",
      "/newsletter": "A thoughtful note",
      "/vault": "Your personal vault",
      "/admin": "Studio admin",
      "/settings": "Account settings",
      "/cart": "Your cart",
    };
    document.title =
      (titles[pathname] || "Purpose Beyond Categories.") + " — NFYNYTY VAULT";
    return () => clearTimeout(hashTimer);
  }, [pathname, hash]);
  return null;
}
export default function App() {
  const [search, setSearch] = useState(false);
  const { authRequest } = useApp();
  const location = useLocation();
  const isWorkspace = location.pathname === "/admin";
  useEffect(() => {
    const fn = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearch((s) => !s);
      }
    };
    document.addEventListener("keydown", fn);
    return () => document.removeEventListener("keydown", fn);
  }, []);
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <Header onSearch={() => setSearch(true)} />
      <main id="main-content" tabIndex={-1}>
        <QuietRoutes>
          {(visibleLocation) => (
            <>
              <PageEffects location={visibleLocation} />
              <Routes location={visibleLocation}>
                <Route path="/" element={<Home />} />
                <Route path="/knowledge" element={<Knowledge />} />
                <Route path="/knowledge/:slug" element={<Article />} />
                <Route path="/quotes" element={<Quotes />} />
                <Route path="/products" element={<Product />} />
                <Route path="/cart" element={<Cart />} />
                <Route path="/products/:slug" element={<Product />} />
                <Route path="/orders/:id" element={<OrderSuccess />} />
                <Route path="/about" element={<About />} />
                <Route path="/reflection" element={<Reflection />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/faq" element={<FAQPage />} />
                <Route path="/newsletter" element={<NewsletterPage />} />
                <Route path="/tools" element={<LegacyProductRedirect />} />
                <Route
                  path="/tools/:slug"
                  element={<LegacyProductRedirect />}
                />
                <Route path="/vault" element={<Vault />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/admin" element={<Admin />} />
                <Route path="/legal/:type" element={<Legal />} />
                <Route path="/unsubscribe" element={<Unsubscribe />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </>
          )}
        </QuietRoutes>
      </main>
      {!isWorkspace && <Footer onSearch={() => setSearch(true)} />}
      {search && <SearchModal onClose={() => setSearch(false)} />}
      {authRequest && <AuthModal />}
    </>
  );
}
