import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Eye,
  EyeOff,
  ArrowRight,
  ArrowUpRight,
  Mail,
  LockKeyhole,
  ShieldCheck,
  User,
  Bookmark,
  BookOpen,
  Quote,
  FileText,
  Check,
  Sprout,
  Settings2,
  LogOut,
  LayoutDashboard,
  Clock,
  Copy,
  Shield,
  KeyRound,
  CheckCircle2,
  Download,
  Info,
} from "lucide-react";
import {
  useApp,
  useData,
  api,
  Button,
  Eyebrow,
  Modal,
  Loading,
  ErrorState,
  EmptyState,
  Field,
  FormError,
  RequireAccount,
  money,
  date,
  Mark,
  Status,
  TextLink,
  copyText,
} from "../lib";
import { ArticleCard, QuoteCard } from "./Library";
export function AuthModal() {
  const { authRequest, setAuthRequest, finishAuth, demoMode, toast } = useApp();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login"),
    [showPass, setShowPass] = useState(false),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [name, setName] = useState(""),
    [code, setCode] = useState(""),
    [twoFactor, setTwoFactor] = useState(false),
    [busy, setBusy] = useState(""),
    [error, setError] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy("form");
    setError("");
    try {
      const d = await api(
        "/api/auth/" + (mode === "login" ? "login" : "register"),
        {
          method: "POST",
          body:
            mode === "login"
              ? { email, password, ...(twoFactor ? { code } : {}) }
              : { email, password, name },
        },
      );
      if (d.requiresTwoFactor) {
        setTwoFactor(true);
        setBusy("");
        return;
      }
      const next = await finishAuth(d);
      toast(
        mode === "login"
          ? "Welcome back. Make yourself at home."
          : "Your vault is ready. A good place to begin.",
      );
      if (next) navigate(next);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };
  const demo = async (role) => {
    setBusy(role);
    setError("");
    try {
      const d = await api("/api/auth/demo", { method: "POST", body: { role } });
      const next = await finishAuth(d);
      navigate(role === "admin" ? "/admin" : next || window.location.pathname);
      toast("You’re exploring a shared demo account.");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  };
  return (
    <Modal
      title={
        mode === "login" ? "Sign in to the vault" : "Create your free account"
      }
      onClose={() => setAuthRequest(null)}
      className="auth-modal"
    >
      <div className="auth-mark">
        <Mark size={43} />
      </div>
      <Eyebrow>YOUR OWN CORNER OF THE VAULT</Eyebrow>
      <h2>
        {twoFactor
          ? "A little extra security."
          : mode === "login"
            ? "Welcome back."
            : "Begin where you are."}
      </h2>
      <p className="auth-subtitle">
        {twoFactor
          ? "Enter the current six-digit code from your authenticator."
          : authRequest.message}
      </p>
      {!twoFactor && (
        <div className="auth-tabs">
          <button
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Sign in
          </button>
          <button
            className={mode === "register" ? "active" : ""}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            Create an account
          </button>
        </div>
      )}
      <form onSubmit={submit}>
        {twoFactor ? (
          <Field
            label="Authenticator code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) =>
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            minLength={6}
            maxLength={6}
            required
            placeholder="000000"
          />
        ) : (
          <>
            {mode === "register" && (
              <Field
                label="Your name"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="What should we call you?"
                minLength={2}
                maxLength={70}
                required
              />
            )}
            <Field
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={254}
              required
            />
            <Field
              label="Password"
              hint={
                mode === "register"
                  ? "At least 8 characters. A little longer is even better."
                  : undefined
              }
            >
              <div className="password-input">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === "register"
                      ? "Create a secure password"
                      : "Your password"
                  }
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  minLength={mode === "register" ? 8 : 1}
                  maxLength={128}
                  required
                />
                <button
                  className="icon-button"
                  type="button"
                  aria-label={showPass ? "Hide password" : "Show password"}
                  onClick={() => setShowPass(!showPass)}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </Field>
          </>
        )}
        <FormError error={error} />
        <Button
          type="submit"
          className="full-width"
          loading={busy === "form"}
          disabled={!!busy}
        >
          {twoFactor
            ? "Verify & sign in"
            : mode === "login"
              ? "Open my vault"
              : "Create my free account"}
          <ArrowRight size={17} />
        </Button>
        {mode === "register" && (
          <p className="auth-consent">
            By creating an account, you agree to our{" "}
            <Link to="/legal/terms" target="_blank">
              Terms
            </Link>{" "}
            and{" "}
            <Link to="/legal/privacy" target="_blank">
              Privacy Policy
            </Link>
            .
          </p>
        )}
      </form>
      {demoMode && !twoFactor && (
        <div className="demo-login">
          <span>JUST LOOKING AROUND? TRY A DEMO.</span>
          <div>
            {[
              ["member", BookOpen, "Member"],
              ["admin", LayoutDashboard, "Admin"],
            ].map(([role, Icon, label]) => (
              <button key={role} disabled={!!busy} onClick={() => demo(role)}>
                <Icon size={16} />
                {busy === role ? "Opening…" : label}
                <ArrowUpRight size={12} />
              </button>
            ))}
          </div>
          <p>Shared preview accounts. Please don’t add personal information.</p>
        </div>
      )}
      <div className="auth-footer">
        <ShieldCheck size={13} /> A calm space. A secure account. No noise.
      </div>
    </Modal>
  );
}
function VaultInner() {
  const { user, saved, logout } = useApp();
  const { data, loading, error, reload } = useData("/api/vault");
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "articles";
  const navigate = useNavigate();
  useEffect(() => reload(), [saved]);
  const activeOrders =
    data?.orders.filter((o) => ["paid", "paid_demo"].includes(o.status)) || [];
  const tabs = [
    ["articles", Bookmark, "Saved articles", data?.articles.length || 0],
    ["quotes", Quote, "Saved reflections", data?.quotes.length || 0],
    ["tools", FileText, "My digital tools", activeOrders.length],
    ["journey", BookOpen, "Reading journey", data?.completed.length || 0],
  ];
  return (
    <section className="vault-page">
      <div className="container">
        <div className="workspace-heading">
          <div>
            <Eyebrow>YOUR PERSONAL VAULT</Eyebrow>
            <h1>
              Welcome back, <em>{user.name.split(" ")[0]}.</em>
            </h1>
            <p>
              A home for good ideas, thoughtful tools, and your next small step.
            </p>
          </div>
          <Link className="settings-link" to="/settings">
            <Settings2 size={18} />
            <span>Account settings</span>
          </Link>
        </div>
        {user.isDemo && (
          <div className="demo-banner">
            <Info size={16} />
            <span>
              You’re in a shared member preview. Saves and demo purchases
              persist, so you can test the whole journey.
            </span>
          </div>
        )}
        <div className="vault-stats">
          <div>
            <span className="stat-icon">
              <Bookmark size={21} />
            </span>
            <div>
              <strong>
                {(data?.articles.length || 0) + (data?.quotes.length || 0)}
              </strong>
              <span>Ideas worth keeping</span>
            </div>
          </div>
          <div>
            <span className="stat-icon">
              <BookOpen size={21} />
            </span>
            <div>
              <strong>{data?.completed.length || 0}</strong>
              <span>Articles explored</span>
            </div>
          </div>
          <div>
            <span className="stat-icon">
              <Sprout size={21} />
            </span>
            <div>
              <strong>{activeOrders.length}</strong>
              <span>Tools for your practice</span>
            </div>
          </div>
        </div>
        <div className="vault-layout">
          <aside className="vault-sidebar">
            <span className="small-label">MAKE YOURSELF AT HOME</span>
            <nav>
              {tabs.map(([id, Icon, label, count]) => (
                <button
                  className={tab === id ? "active" : ""}
                  key={id}
                  onClick={() => setParams({ tab: id })}
                >
                  <Icon size={18} />
                  {label}
                  <span>{count}</span>
                </button>
              ))}
            </nav>
            <div className="vault-sidebar-note">
              <Sprout size={29} strokeWidth={1.2} />
              <h3>
                No rush.
                <br />
                You’re right here.
              </h3>
              <p>
                Your next small step doesn’t need to look like anyone else’s.
              </p>
              <TextLink to="/knowledge">Find a new idea</TextLink>
            </div>
            {user.role === "admin" && (
              <Link className="workspace-side-link" to="/admin">
                <LayoutDashboard size={16} />
                Studio admin
                <ArrowUpRight size={15} />
              </Link>
            )}
          </aside>
          <div className="vault-content">
            <div className="results-heading">
              <h2>
                {tab === "articles"
                  ? "Ideas to come back to."
                  : tab === "quotes"
                    ? "Words that stayed with you."
                    : tab === "tools"
                      ? "A little support for your practice."
                      : "A little further than before."}
              </h2>
              {tab === "articles" && (
                <TextLink to="/knowledge">Explore more</TextLink>
              )}
            </div>
            {loading ? (
              <Loading compact />
            ) : error ? (
              <ErrorState message={error} retry={reload} />
            ) : tab === "articles" ? (
              data.articles.length ? (
                <div className="article-grid vault-article-grid">
                  {data.articles.map((a) => (
                    <ArticleCard key={a.id} article={a} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="Your next good idea is out there."
                  text="Tap the bookmark on any article to keep it here. Build a collection that feels like you."
                >
                  <Button to="/knowledge" arrow>
                    Explore the Knowledge Hub
                  </Button>
                </EmptyState>
              )
            ) : tab === "quotes" ? (
              data.quotes.length ? (
                <div className="quotes-grid vault-quotes-grid">
                  {data.quotes.map((q, i) => (
                    <QuoteCard key={q.id} quote={q} index={i} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<Quote size={30} />}
                  title="Some words are worth keeping."
                  text="Save a reflection from the quotes library, and it will be here when you need it."
                >
                  <Button to="/quotes" arrow>
                    Find a little perspective
                  </Button>
                </EmptyState>
              )
            ) : tab === "tools" ? (
              data.orders.length ? (
                <div className="my-tools">
                  {data.orders.map((o) => (
                    <div className="my-tool" key={o.id}>
                      <div className={"my-tool-icon " + o.tier.toLowerCase()}>
                        <FileText size={29} strokeWidth={1.2} />
                      </div>
                      <div>
                        <h3>{o.name}</h3>
                        <p>
                          {o.tier} edition <span>·</span>{" "}
                          {date(o.created_at, true)}
                        </p>
                        <Status value={o.status} />
                      </div>
                      <div>
                        <strong>{money(o.total, o.currency)}</strong>
                        <Link className="text-link" to={"/orders/" + o.id}>
                          {["paid", "paid_demo"].includes(o.status)
                            ? "View & download"
                            : "View order"}{" "}
                          <ArrowUpRight size={15} />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={<FileText size={30} />}
                  title="Ideas first. Tools when you’re ready."
                  text="Your purchased planners will live here, ready to download whenever your practice needs them."
                >
                  <Button to="/products" secondary arrow>
                    Explore the digital tools
                  </Button>
                </EmptyState>
              )
            ) : data.completed.length ? (
              <div className="reading-history">
                {data.completed.map((a, i) => (
                  <Link key={a.id} to={"/knowledge/" + a.slug}>
                    <span className="history-check">
                      <Check size={17} />
                    </span>
                    <div>
                      <h3>{a.title}</h3>
                      <span>Read on {date(a.completed_at, true)}</span>
                    </div>
                    <ArrowUpRight size={18} />
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<BookOpen size={30} />}
                title="Every idea is a starting point."
                text="When you finish an article, mark it as read. Your reading journey will quietly take shape here."
              >
                <Button to="/knowledge" arrow>
                  Begin with one good idea
                </Button>
              </EmptyState>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
export function Vault() {
  return (
    <RequireAccount>
      <VaultInner />
    </RequireAccount>
  );
}
function SettingsInner() {
  const { user, refreshAuth, toast, setUser } = useApp();
  const [name, setName] = useState(user.name),
    [currentPassword, setCurrentPassword] = useState(""),
    [password, setPassword] = useState(""),
    [mfaPassword, setMfaPassword] = useState(""),
    [code, setCode] = useState(""),
    [setup, setSetup] = useState(null),
    [busy, setBusy] = useState(""),
    [errors, setErrors] = useState({});
  const run = async (key, fn) => {
    setBusy(key);
    setErrors((e) => ({ ...e, [key]: "" }));
    try {
      await fn();
    } catch (e) {
      setErrors((x) => ({ ...x, [key]: e.message }));
    } finally {
      setBusy("");
    }
  };
  const profile = (e) => {
    e.preventDefault();
    run("profile", async () => {
      const d = await api("/api/account", { method: "PATCH", body: { name } });
      setUser(d.user);
      toast("Your profile has been updated.");
    });
  };
  const changePass = (e) => {
    e.preventDefault();
    run("password", async () => {
      await api("/api/account/password", {
        method: "POST",
        body: { currentPassword, password },
      });
      setPassword("");
      setCurrentPassword("");
      toast("Password updated. Other sessions have been signed out.");
    });
  };
  const mfa = (e) => {
    e.preventDefault();
    run("mfa", async () => {
      if (user.twoFactorEnabled) {
        await api("/api/account/2fa/disable", {
          method: "POST",
          body: { password: mfaPassword, code },
        });
        toast("Two-factor authentication disabled.");
        setCode("");
        setMfaPassword("");
        await refreshAuth();
      } else if (setup) {
        await api("/api/account/2fa/confirm", {
          method: "POST",
          body: { code },
        });
        toast("A little extra security. Two-factor authentication is on.");
        setSetup(null);
        setCode("");
        setMfaPassword("");
        await refreshAuth();
      } else {
        setSetup(
          await api("/api/account/2fa/setup", {
            method: "POST",
            body: { password: mfaPassword },
          }),
        );
      }
    });
  };
  return (
    <section className="container settings-page">
      <nav className="breadcrumb">
        <Link to="/vault">Your vault</Link>
        <ArrowRight size={12} />
        <span>Account settings</span>
      </nav>
      <Eyebrow>MAKE IT YOURS</Eyebrow>
      <h1>
        A little <em>housekeeping.</em>
      </h1>
      <p className="page-description">
        Your details, your security, your peace of mind.
      </p>
      {user.isDemo && (
        <div className="demo-banner">
          <Info size={16} />
          <span>
            Security settings cannot be changed for shared demo accounts. Create
            a free personal account to try password and authenticator settings.
          </span>
        </div>
      )}
      <div className="settings-layout">
        <div className="settings-card">
          <div className="settings-card-heading">
            <User size={21} />
            <div>
              <h2>Your profile</h2>
              <p>The small details that make your vault feel like you.</p>
            </div>
          </div>
          <form onSubmit={profile}>
            <Field
              label="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              maxLength={70}
              required
            />
            <Field
              label="Email address"
              type="email"
              value={user.email}
              disabled
              hint="Your email is the permanent sign-in address for this account."
            />
            <FormError error={errors.profile} />
            <Button type="submit" loading={busy === "profile"}>
              Save changes <Check size={16} />
            </Button>
          </form>
        </div>
        <div className="settings-card">
          <div className="settings-card-heading">
            <KeyRound size={21} />
            <div>
              <h2>A secure password</h2>
              <p>A fresh password also signs out your other sessions.</p>
            </div>
          </div>
          <form onSubmit={changePass}>
            <Field
              label="Current password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              disabled={user.isDemo}
            />
            <Field
              label="New password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={128}
              required
              disabled={user.isDemo}
              hint="Use at least 8 characters. Choose something unique."
            />
            <FormError error={errors.password} />
            <Button
              type="submit"
              secondary
              loading={busy === "password"}
              disabled={user.isDemo}
            >
              Update password <ArrowRight size={16} />
            </Button>
          </form>
        </div>
        <div className="settings-card settings-mfa">
          <div className="settings-card-heading">
            <ShieldCheck size={23} />
            <div>
              <h2>One more layer of protection</h2>
              <p>Use a six-digit authenticator code alongside your password.</p>
            </div>
            <span
              className={
                "status " +
                (user.twoFactorEnabled ? "status-approved" : "status-draft")
              }
            >
              {user.twoFactorEnabled ? "Enabled" : "Not enabled"}
            </span>
          </div>
          <form onSubmit={mfa}>
            {!setup && (
              <Field
                label="Confirm your password"
                type="password"
                autoComplete="current-password"
                value={mfaPassword}
                onChange={(e) => setMfaPassword(e.target.value)}
                required
                disabled={user.isDemo}
              />
            )}
            {setup && (
              <div className="mfa-setup">
                <strong>1. Add an account in your authenticator app.</strong>
                <p>
                  Choose “Enter a setup key”, use your email as the account
                  name, and select a time-based code. Copy the key below.
                </p>
                <div className="mfa-secret">
                  <code>{setup.secret}</code>
                  <button
                    className="icon-button"
                    type="button"
                    aria-label="Copy authenticator secret"
                    onClick={async () => {
                      await copyText(setup.secret);
                      toast("Setup key copied. Store it somewhere safe.");
                    }}
                  >
                    <Copy size={17} />
                  </button>
                </div>
                <p>
                  <strong>Keep this key in a secure password manager.</strong>{" "}
                  It is your backup if you lose your authenticator. No recovery
                  codes or email recovery are available in this version.
                </p>
                <strong>2. Verify a code to finish setup.</strong>
              </div>
            )}
            {(setup || user.twoFactorEnabled) && (
              <Field
                label="Current authenticator code"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) =>
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                minLength={6}
                maxLength={6}
                placeholder="000000"
                required
              />
            )}
            <FormError error={errors.mfa} />
            <Button
              type="submit"
              secondary
              loading={busy === "mfa"}
              disabled={user.isDemo}
            >
              {user.twoFactorEnabled
                ? "Disable two-factor authentication"
                : setup
                  ? "Verify & enable"
                  : "Set up two-factor authentication"}
              <Shield size={16} />
            </Button>
          </form>
        </div>
      </div>
      <div className="account-privacy-note">
        <ShieldCheck size={18} />
        <p>
          Your information is stored in the site’s database, not sold or shared
          with ad networks. Read the{" "}
          <Link to="/legal/privacy">Privacy Policy</Link> for details about this
          preview and your data.
        </p>
      </div>
    </section>
  );
}
export function Settings() {
  return (
    <RequireAccount>
      <SettingsInner />
    </RequireAccount>
  );
}
