import { artwork } from "./content/reference-artwork";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import {
  X,
  Check,
  AlertCircle,
  ArrowRight,
  Bookmark,
  Loader2,
  Sprout,
  Infinity as InfinityIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { createPortal } from "react-dom";
export async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "X-Vault-Request": "1",
      ...options.headers,
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(
      data.error || "Something went wrong. Please try again.",
    );
    err.status = res.status;
    throw err;
  }
  return data;
}
export function useData(url) {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);
  useEffect(() => {
    if (!url) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api(url, { signal: controller.signal })
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch((e) => {
        if (e.name !== "AbortError") {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [url, version]);
  return { data, error, loading, reload, setData };
}
export function useDebounced(value, delay = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
const Context = createContext(null);
export function AppProvider({ children }) {
  const [user, setUser] = useState(null),
    [saved, setSaved] = useState({ article: [], quote: [] }),
    [ready, setReady] = useState(false),
    [demoMode, setDemoMode] = useState(false),
    [authRequest, setAuthRequest] = useState(null),
    [toasts, setToasts] = useState([]);
  const toast = useCallback((message, type = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);
  const refreshAuth = useCallback(async () => {
    try {
      const d = await api("/api/auth/me");
      setUser(d.user);
      setSaved(d.saved);
      setDemoMode(d.demoMode);
      return d;
    } finally {
      setReady(true);
    }
  }, []);
  useEffect(() => {
    refreshAuth().catch(() =>
      toast("We couldn’t connect to the vault. Please refresh.", "error"),
    );
  }, []);
  const openAuth = (
    next = "/vault",
    message = "A little space for your growth.",
  ) => setAuthRequest({ next, message });
  const toggleSave = async (type, id) => {
    if (!user) {
      setAuthRequest({
        save: { type, id },
        next: null,
        message: "Keep the ideas that stay with you.",
      });
      return;
    }
    try {
      const d = await api("/api/saved", { method: "POST", body: { type, id } });
      setSaved(d.saved);
      toast(
        d.isSaved
          ? "Saved to your personal vault."
          : "Removed from your vault.",
      );
    } catch (e) {
      toast(e.message, "error");
    }
  };
  const finishAuth = async (d) => {
    setUser(d.user);
    setSaved(d.saved);
    const next = authRequest?.next;
    if (
      authRequest?.save &&
      !d.saved[authRequest.save.type]?.includes(authRequest.save.id)
    ) {
      const r = await api("/api/saved", {
        method: "POST",
        body: authRequest.save,
      });
      setSaved(r.saved);
      toast("Saved to your personal vault.");
    }
    setAuthRequest(null);
    return next;
  };
  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
    setSaved({ article: [], quote: [] });
    toast("Signed out. Take a little calm with you.");
  };
  return (
    <Context.Provider
      value={{
        user,
        setUser,
        saved,
        setSaved,
        ready,
        demoMode,
        authRequest,
        setAuthRequest,
        openAuth,
        finishAuth,
        refreshAuth,
        toggleSave,
        logout,
        toast,
      }}
    >
      {children}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div className={"toast " + t.type} key={t.id}>
            {t.type === "error" ? (
              <AlertCircle size={18} />
            ) : (
              <Check size={18} />
            )}
            <span>{t.message}</span>
            <button
              onClick={() => setToasts((v) => v.filter((x) => x.id !== t.id))}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </Context.Provider>
  );
}
export const useApp = () => useContext(Context);
export function Mark({ size = 36 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M22 22C17 11 5 12 5 22s12 11 17 0 17-10 17 0-12 11-17 0Z"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M22 22C17 16 9 16 9 22s8 6 13 0 13-6 13 0-8 6-13 0Z"
        stroke="currentColor"
        strokeWidth="1.05"
      />
    </svg>
  );
}
export function Logo({ light = false }) {
  return (
    <Link
      to="/"
      className={"brand reference-brand " + (light ? "brand-light" : "")}
      aria-label="NFYNYTY VAULT home"
    >
      <img
        {...artwork("vault-logo", "(max-width: 780px) 110px, 11vw")}
        alt="NFYNYTY VAULT"
        width="90"
        height="49"
      />
    </Link>
  );
}
export function Eyebrow({ children, icon = false }) {
  return (
    <div className="eyebrow">
      {icon && <Sprout size={15} strokeWidth={1.5} />}
      <span>{children}</span>
    </div>
  );
}
export function Button({
  children,
  to,
  secondary = false,
  className = "",
  arrow = false,
  loading = false,
  ...props
}) {
  const cn = `button ${secondary ? "button-secondary" : "button-primary"} ${className}`;
  const content = (
    <>
      {loading ? <Loader2 className="spin" size={17} /> : null}
      {children}
      {arrow && <ArrowRight size={17} />}
    </>
  );
  return to ? (
    <Link className={cn} to={to} {...props}>
      {content}
    </Link>
  ) : (
    <button className={cn} {...props} disabled={loading || props.disabled}>
      {content}
    </button>
  );
}
export function TextLink({ children, to, ...props }) {
  return (
    <Link to={to} className="text-link" {...props}>
      {children}
      <ArrowRight size={17} />
    </Link>
  );
}
export function SaveButton({ type = "article", id, className = "" }) {
  const { saved, toggleSave } = useApp();
  const isSaved = saved[type]?.includes(id);
  return (
    <button
      className={`icon-button save-button ${isSaved ? "is-saved" : ""} ${className}`}
      title={isSaved ? "Remove from your vault" : "Save to your vault"}
      aria-label={isSaved ? "Remove from your vault" : "Save to your vault"}
      aria-pressed={isSaved}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleSave(type, id);
      }}
    >
      <Bookmark
        size={18}
        fill={isSaved ? "currentColor" : "none"}
        strokeWidth={1.5}
      />
    </button>
  );
}
export function Modal({
  children,
  onClose,
  title,
  wide = false,
  className = "",
}) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const fn = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const items = [
          ...ref.current.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), select, textarea, a[href], [tabindex="0"]',
          ),
        ].filter((el) => el.offsetParent !== null);
        if (!items.length) {
          e.preventDefault();
          return;
        }
        const first = items[0],
          last = items[items.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === ref.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", fn);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", fn);
      prev?.focus?.();
    };
  }, []);
  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className={`modal ${wide ? "modal-wide" : ""} ${className}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        ref={ref}
      >
        <button
          className="icon-button modal-close"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X size={21} />
        </button>
        {children}
      </section>
    </div>,
    document.body,
  );
}
export function Loading({ compact = false }) {
  return (
    <div className={compact ? "loading compact" : "loading"} role="status">
      <Mark size={38} />
      <span>Opening the vault…</span>
    </div>
  );
}
export function ErrorState({ message, retry }) {
  return (
    <div className="empty-state">
      <AlertCircle size={28} />
      <h3>A small interruption.</h3>
      <p>{message}</p>
      {retry && (
        <Button secondary onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  );
}
export function EmptyState({
  title = "A little room for something good.",
  text,
  children,
  icon,
}) {
  return (
    <div className="empty-state">
      {icon || <Bookmark size={28} strokeWidth={1.3} />}
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}
export function Field({ label, error, hint, children, ...props }) {
  const decorate = (nodes) =>
    React.Children.map(nodes, (node) => {
      if (!React.isValidElement(node)) return node;
      if (["input", "select", "textarea"].includes(node.type))
        return React.cloneElement(node, { "aria-label": label });
      return node.props.children
        ? React.cloneElement(node, {}, decorate(node.props.children))
        : node;
    });
  return (
    <label className="field">
      <span>{label}</span>
      {children ? decorate(children) : <input {...props} aria-label={label} />}
      {hint && <small>{hint}</small>}
      {error && <small className="form-error">{error}</small>}
    </label>
  );
}
export function FormError({ error }) {
  return error ? (
    <div className="form-error error-box" role="alert">
      <AlertCircle size={16} />
      {error}
    </div>
  ) : null;
}
export const money = (cents = 0, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "PKR" ? 0 : 2,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
export const date = (d, short = false) =>
  new Date(d.includes("T") ? d : d.replace(" ", "T") + "Z").toLocaleDateString(
    "en-US",
    {
      month: short ? "short" : "long",
      day: "numeric",
      year: short ? undefined : "numeric",
    },
  );
export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {}
  }
  const t = document.createElement("textarea");
  t.value = text;
  t.style.position = "fixed";
  t.style.opacity = "0";
  document.body.appendChild(t);
  t.select();
  const ok = document.execCommand("copy");
  t.remove();
  if (!ok)
    throw new Error(
      "Copy is not available in this browser. Please select and copy the text.",
    );
}
export function Status({ value }) {
  const labels = {
    paid_demo: "Demo complete",
    refunded_demo: "Demo reversed",
    paid: "Paid",
    pending: "Pending",
    approved: "Approved",
    rejected: "Not approved",
    published: "Published",
    draft: "Draft",
    void: "Voided",
  };
  return (
    <span className={"status status-" + value}>{labels[value] || value}</span>
  );
}
export function DownloadButton({
  id,
  label = "Download planner",
  className = "",
}) {
  return (
    <a
      className={"button button-primary " + className}
      href={`/api/orders/${id}/download`}
      download
    >
      {label}
      <ArrowRight size={16} />
    </a>
  );
}
export function RequireAccount({
  children,
  title = "Your own corner of the vault.",
}) {
  const { user, ready, openAuth } = useApp();
  if (!ready) return <Loading />;
  if (!user)
    return (
      <div className="container section">
        <EmptyState
          title={title}
          text="Sign in to save ideas, revisit your reading, and keep your tools in one thoughtful place."
        >
          <Button onClick={() => openAuth(window.location.pathname)}>
            Sign in to your vault <ArrowRight size={17} />
          </Button>
        </EmptyState>
      </div>
    );
  return children;
}
