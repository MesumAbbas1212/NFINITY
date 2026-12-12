import { faqItems, faqMetadata } from "../shared/faq-content.js";
import { db, DEMO_MODE } from "./db.js";
const escape = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function siteOrigin(req) {
  return process.env.PUBLIC_URL
    ? new URL(process.env.PUBLIC_URL).origin
    : `${req.protocol}://${req.get("host")}`;
}
export function sitemap(req) {
  const origin = siteOrigin(req);
  const urls = [
    "/",
    "/knowledge",
    "/quotes",
    "/products",
    "/about",
    "/reflection",
    "/contact",
    "/faq",
    ...db
      .prepare("SELECT slug FROM articles WHERE status='published'")
      .all()
      .map((a) => "/knowledge/" + a.slug),
    ...db
      .prepare("SELECT slug FROM products WHERE active=1")
      .all()
      .map((p) => "/products/" + p.slug),
  ];
  return (
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls
      .map((u) => "<url><loc>" + escape(origin + u) + "</loc></url>")
      .join("") +
    "</urlset>"
  );
}
export function renderHtml(template, req) {
  const origin = siteOrigin(req),
    url = origin + req.path;
  const routes = {
    "/cart": ["Your cart", "Review your digital products before checkout."],
    "/reflection": [
      "Your Ideas Shape What’s Next",
      "Share what you need, what you wish existed, or the product you believe should be created. Your voice helps shape our future creations.",
    ],
    "/contact": [
      "Contact NFYNYTY VAULT",
      "Product questions, account support, or a conversation. Get in touch with NFYNYTY VAULT.",
    ],
    "/faq": ["Frequently Asked Questions", faqMetadata.introduction],
    "/newsletter": [
      "A thoughtful note",
      "Product updates, practical ideas, and purposeful things from NFYNYTY VAULT.",
    ],
    "/": [
      "Purpose Beyond Categories. Ideas Into Solutions.",
      "NFYNYTY VAULT is an independent digital brand creating purposeful digital products for real people and real needs. Ideas Into Solutions.",
    ],
    "/knowledge": [
      "The Knowledge Hub",
      "Practical articles on discipline, focus, consistency, and peaceful productivity. Learn first. Grow at your own pace.",
    ],
    "/quotes": [
      "Words to come back to",
      "Explore sourced timeless quotes and original reflections for a more intentional life.",
    ],
    "/products": [
      "The Hard Thing First",
      "A daily discipline and productivity planner by NFYNYTY VAULT. Undated, print-ready PDFs to support your practice.",
    ],
    "/about": [
      "More Than Just Products",
      "Purpose Beyond Categories. Discover the independent digital brand turning real needs into purposeful products.",
    ],
  };
  let [title, description] = routes[req.path] || [
    "Purpose Beyond Categories.",
    "Purposeful digital products. Real people. Real needs. Ideas Into Solutions.",
  ];
  let image = origin + "/images/reference-hd/mountain-hero-2560.webp",
    schema = null,
    exists = true;
  if (req.path.startsWith("/knowledge/")) {
    const a = db
      .prepare("SELECT * FROM articles WHERE slug=? AND status='published'")
      .get(req.path.split("/")[2]);
    if (a && req.path.split("/").length === 3) {
      title = a.title;
      description = a.excerpt;
      image = origin + a.image;
      schema = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: a.title,
        description: a.excerpt,
        image,
        author: { "@type": "Organization", name: "NFYNYTY VAULT Studio" },
        publisher: { "@type": "Organization", name: "NFYNYTY VAULT" },
        datePublished: a.published_at,
        mainEntityOfPage: url,
        articleSection: a.category,
        articleBody: a.content.replace(/^##?\s+|^>\s+|^-\s+/gm, ""),
      };
    } else exists = false;
  } else if (req.path === "/products" || req.path.startsWith("/products/")) {
    const productSlug =
      req.path === "/products"
        ? "the-hard-thing-first"
        : req.path.split("/")[2];
    const validPath =
      req.path === "/products" || req.path.split("/").length === 3;
    const p = validPath
      ? db
          .prepare("SELECT * FROM products WHERE active=1 AND slug=?")
          .get(productSlug)
      : null;
    if (p) {
      title = req.path === "/products" ? p.name : p.name + " — " + p.tier;
      description = p.description;
      schema = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: title,
        description,
        brand: { "@type": "Brand", name: "NFYNYTY VAULT" },
        category: "Digital PDF planner",
      };
    } else if (req.path !== "/products") exists = false;
  } else if (
    !routes[req.path] &&
    !/^\/(vault|admin|settings|unsubscribe|orders\/[^/]+|legal\/(privacy|terms|refunds))$/.test(
      req.path,
    )
  )
    exists = false;
  if (req.path === "/faq")
    schema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    };
  const privatePage = /^\/(vault|admin|settings|orders|unsubscribe|cart)/.test(
    req.path,
  );
  if (!exists) {
    title = "A small detour — Page not found";
    description = "This path has wandered. Find your way back to the vault.";
  }
  const fullTitle = title + " — NFYNYTY VAULT";
  const extras = `<link rel="canonical" href="${escape(url)}"/><meta property="og:url" content="${escape(url)}"/><meta property="og:image" content="${escape(image)}"/><meta property="og:type" content="${schema?.["@type"] === "Article" ? "article" : "website"}"/><meta name="twitter:card" content="summary_large_image"/>${DEMO_MODE || privatePage || !exists ? '<meta name="robots" content="noindex,nofollow"/>' : ""}${schema ? '<script type="application/ld+json">' + JSON.stringify(schema).replaceAll("<", "\\u003c") + "</script>" : ""}`;
  const html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escape(fullTitle)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escape(description)}"/>`,
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escape(fullTitle)}"/>`,
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escape(description)}"/>`,
    )
    .replace("</head>", extras + "</head>");
  return { html, status: exists ? 200 : 404 };
}
