import { useLayoutEffect } from "react";

const BLOCKS = [
  ".pillar-card",
  ".article-card",
  ".quote-card",
  ".product-card",
  ".belief-grid > div",
  ".content-vault-grid > div",
  ".howto-grid > div",
  ".photo-tag",
  ".hero-caption",
  ".hero-quote-card",
  ".purpose-pillar",
  ".reference-feature-copy",
  ".reference-ideas-copy",
  ".hero-ctas",
  ".hero-footnote",
  ".intro-footnote",
  ".feature-points",
  ".philosophy-strip > h2",
  ".quote-feature",
  ".article-takeaway",
  "[data-quiet-block]",
].join(",");
const IMAGES = [
  ".hero-photo",
  ".article-image-link > img",
  ".featured-article-image > img",
  ".article-cover",
  ".about-image > img",
  ".tool-feature-art > .planner-scene",
  ".product-card-art > .planner-scene",
  ".product-gallery > .planner-scene",
  "[data-quiet-image]",
].join(",");
const TEXT = "h1,h2,h3,p,blockquote,.eyebrow";
const SKIP = [
  "[data-quiet-skip]",
  ".modal-backdrop",
  ".faq-list",
  ".planner-scene",
  ".planner-page-preview",
  ".empty-state",
  ".newsletter-success",
  ".demo-notice",
  ".form-error",
  "form",
  ".loading",
  ".article-byline",
  ".article-signoff",
  ".article-contents",
  ".quote-card-footer",
  ".product-checkout-note",
  ".consent",
  ".quote-source",
  ".small",
  "[role='alert']",
  "[role='status']",
].join(",");

/** One observer per live page; nothing is hidden until enhancement is available. */
export function useQuietReveal(rootRef, enabled, mode = "editorial") {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled || mode === "utility" || !window.IntersectionObserver)
      return;

    let stopped = false;
    let scanFrame = 0;
    const managed = new Set();
    const timers = new Map();
    const deferred = new Set();
    const imageListeners = new Map();

    const delayFor = (element, kind) => {
      if (kind === "image") return 0;
      const siblings = Array.from(element.parentElement?.children || []).filter(
        (child) =>
          child.matches(BLOCKS) ||
          (child.matches(TEXT) && !child.closest(SKIP)),
      );
      return Math.min(Math.max(siblings.indexOf(element), 0), 4) * 150;
    };

    const settle = (element) => {
      element.removeAttribute("data-quiet-running");
      clearTimeout(timers.get(element));
      timers.delete(element);
    };

    const reveal = (element, instant = false) => {
      if (stopped || !element.isConnected) return;
      observer.unobserve(element);
      deferred.delete(element);
      if (instant) element.setAttribute("data-quiet-instant", "");
      element.setAttribute("data-quiet-state", "visible");
      element.setAttribute("data-quiet-running", "");
      const wait = instant
        ? 0
        : Number(element.dataset.quietDelay || 0) +
          (element.matches(".reference-hero-art,.reference-feature-image")
            ? 1900
            : 1450);
      timers.set(
        element,
        setTimeout(() => settle(element), wait),
      );
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const batchSlots = new Map();
        for (const { target, isIntersecting } of entries) {
          if (!isIntersecting) continue;
          // Restart stagger groups on later scroll batches rather than making a
          // newly reached paragraph wait for siblings already far above it.
          if (window.scrollY > 80 && target.dataset.quiet === "text") {
            const group = target.parentElement;
            const slot = batchSlots.get(group) || 0;
            batchSlots.set(group, slot + 1);
            const delay = Math.min(slot, 4) * 150;
            target.dataset.quietDelay = String(delay);
            target.style.setProperty("--quiet-delay", `${delay}ms`);
          }
          // Decode/load before showing a photograph; failed images never stay hidden.
          if (target.tagName === "IMG" && !target.complete) {
            if (!imageListeners.has(target)) {
              const done = () => {
                target.removeEventListener("load", done);
                target.removeEventListener("error", done);
                imageListeners.delete(target);
                reveal(target);
              };
              imageListeners.set(target, done);
              target.addEventListener("load", done, { once: true });
              target.addEventListener("error", done, { once: true });
            }
            observer.unobserve(target);
            continue;
          }
          reveal(target);
        }
      },
      { rootMargin: "0px 0px -24px 0px", threshold: 0.06 },
    );

    const prepare = (element, kind) => {
      if (
        managed.has(element) ||
        element.closest("[data-quiet-skip], .modal-backdrop")
      )
        return;
      // Never hide a control or a block containing the user's current keyboard focus.
      const focused =
        document.activeElement !== document.body &&
        element.contains(document.activeElement);
      managed.add(element);
      const delay = delayFor(element, kind);
      element.dataset.quiet = kind;
      element.dataset.quietDelay = String(delay);
      element.style.setProperty("--quiet-delay", `${delay}ms`);
      element.dataset.quietState = "ready";
      if (focused) reveal(element, true);
      else {
        deferred.add(element);
        observer.observe(element);
      }
    };

    const scan = () => {
      if (stopped) return;
      // Outer blocks are prepared first, so nested text doesn't move twice.
      root.querySelectorAll(BLOCKS).forEach((element) => {
        if (!element.parentElement?.closest("[data-quiet='text']"))
          prepare(element, "text");
      });
      root.querySelectorAll(TEXT).forEach((element) => {
        if (
          element.closest(SKIP) ||
          element.parentElement?.closest("[data-quiet='text']")
        )
          return;
        prepare(element, "text");
      });
      root
        .querySelectorAll(IMAGES)
        .forEach((element) => prepare(element, "image"));
      // Retire disconnected cards promptly after filtering, without retaining their DOM.
      for (const element of managed) {
        if (!element.isConnected) {
          observer.unobserve(element);
          settle(element);
          deferred.delete(element);
          managed.delete(element);
          const listener = imageListeners.get(element);
          if (listener) {
            element.removeEventListener("load", listener);
            element.removeEventListener("error", listener);
            imageListeners.delete(element);
          }
        }
      }
    };

    scan();
    const mutations = new MutationObserver((records) => {
      if (
        !records.some(
          (record) => record.addedNodes.length || record.removedNodes.length,
        )
      )
        return;
      cancelAnimationFrame(scanFrame);
      scanFrame = requestAnimationFrame(scan);
    });
    mutations.observe(root, { childList: true, subtree: true });

    const focus = (event) => {
      let element = event.target.closest?.("[data-quiet]");
      while (element && root.contains(element)) {
        if (
          element.dataset.quietState !== "visible" ||
          element.hasAttribute("data-quiet-running")
        )
          reveal(element, true);
        element = element.parentElement?.closest("[data-quiet]");
      }
    };
    const end = (event) => {
      if (
        event.target.matches?.("[data-quiet]") &&
        event.propertyName === "opacity"
      )
        settle(event.target);
    };
    root.addEventListener("focusin", focus);
    root.addEventListener("transitionend", end);

    return () => {
      stopped = true;
      cancelAnimationFrame(scanFrame);
      observer.disconnect();
      mutations.disconnect();
      root.removeEventListener("focusin", focus);
      root.removeEventListener("transitionend", end);
      timers.forEach(clearTimeout);
      for (const [image, listener] of imageListeners) {
        image.removeEventListener("load", listener);
        image.removeEventListener("error", listener);
      }
      for (const element of managed) {
        [
          "data-quiet",
          "data-quiet-state",
          "data-quiet-delay",
          "data-quiet-running",
          "data-quiet-instant",
        ].forEach((name) => element.removeAttribute(name));
        element.style.removeProperty("--quiet-delay");
      }
      managed.clear();
      deferred.clear();
    };
  }, [rootRef, enabled, mode]);
}
