import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useMotionAllowed } from "./preferences";
import { useQuietReveal } from "./useQuietReveal";

const PAGE_DURATION = 600;

/** A short-lived, inert visual snapshot. The outgoing React page is NOT mounted twice. */
function freezePage(source) {
  const bounds = source.getBoundingClientRect();
  const opacity = getComputedStyle(source).opacity;
  const clone = source.cloneNode(true);
  const originals = source.querySelectorAll("[data-quiet]");
  const copies = clone.querySelectorAll("[data-quiet]");
  // Read before writing, once per navigation; there is no per-frame layout work.
  const paint = Array.from(originals, (element) => {
    const style = getComputedStyle(element);
    return {
      opacity: style.opacity,
      transform: style.transform,
      filter: style.filter,
    };
  });
  copies.forEach((element, index) => {
    for (const [property, value] of Object.entries(paint[index]))
      element.style.setProperty(property, value, "important");
  });
  clone.className = "quiet-page-snapshot-content";
  clone.removeAttribute("data-quiet-current");
  clone.removeAttribute("tabindex");
  clone.setAttribute("aria-hidden", "true");
  clone.setAttribute("inert", "");
  clone.style.setProperty("--quiet-outgoing-opacity", opacity);
  Object.assign(clone.style, {
    position: "absolute",
    top: `${bounds.top}px`,
    left: `${bounds.left}px`,
    width: `${bounds.width}px`,
    margin: "0",
  });
  clone.querySelectorAll("[id],[name],[autofocus]").forEach((element) => {
    element.removeAttribute("id");
    element.removeAttribute("name");
    element.removeAttribute("autofocus");
  });
  clone
    .querySelectorAll("a,button,input,textarea,select,[tabindex]")
    .forEach((element) => element.setAttribute("tabindex", "-1"));
  clone.querySelectorAll('input[type="password"]').forEach((element) => {
    element.value = "";
  });
  clone
    .querySelectorAll("script,style,link,iframe")
    .forEach((element) => element.remove());
  return clone;
}

function QuietPage({ frame, motion, pageRef, finish, children }) {
  const mode = /^\/(admin|vault|settings|orders)(\/|$)/.test(
    frame.location.pathname,
  )
    ? "utility"
    : "editorial";
  useQuietReveal(pageRef, motion, mode);
  return (
    <div
      ref={pageRef}
      className={`quiet-page${frame.entering && motion ? " quiet-page-entering" : ""}`}
      data-quiet-current="true"
      data-quiet-route={frame.location.pathname}
      data-quiet-phase={frame.entering && motion ? "entering" : "idle"}
      onAnimationEnd={(event) => {
        if (
          event.target === event.currentTarget &&
          event.animationName === "quiet-page-in"
        )
          finish(frame.id);
      }}
    >
      {children(frame.location)}
    </div>
  );
}

/** CSS cross-fades path changes; query filters stay immediate and preserve component state. */
export function QuietRoutes({ children }) {
  const location = useLocation();
  const motion = useMotionAllowed();
  const [frame, setFrame] = useState({ id: 0, location, entering: false });
  const frameRef = useRef(frame);
  const nextId = useRef(0);
  const pageRef = useRef(null);
  const snapshotRef = useRef(null);
  const timer = useRef(null);
  const moveFocus = useRef(false);
  frameRef.current = frame;

  const finish = useCallback((id) => {
    if (frameRef.current.id !== id) return;
    clearTimeout(timer.current);
    snapshotRef.current?.replaceChildren();
    setFrame((previous) =>
      previous.entering ? { ...previous, entering: false } : previous,
    );
    // Restore focus only when the clicked page content was removed; never steal it from a new control.
    if (moveFocus.current && document.activeElement === document.body) {
      document.getElementById("main-content")?.focus({ preventScroll: true });
    }
    moveFocus.current = false;
  }, []);

  useLayoutEffect(() => {
    const previous = frameRef.current;
    if (previous.location === location) {
      if (!motion && previous.entering) finish(previous.id);
      return;
    }
    if (previous.location.pathname === location.pathname) {
      const next = { ...previous, location };
      frameRef.current = next;
      setFrame(next);
      return;
    }
    clearTimeout(timer.current);
    snapshotRef.current?.replaceChildren();
    moveFocus.current =
      pageRef.current?.contains(document.activeElement) ?? false;
    if (motion && pageRef.current && !document.hidden) {
      const source = pageRef.current;
      const snapshot = freezePage(source);
      snapshotRef.current?.append(snapshot);
      // Keep independently scrolled reading panes frozen at their current position.
      // The clone must be attached before it has a measurable scroll range.
      const panes = snapshot.querySelectorAll("[data-quiet-scroll]");
      source.querySelectorAll("[data-quiet-scroll]").forEach((pane, index) => {
        const copy = panes[index];
        if (!copy) return;
        copy.style.setProperty("scroll-behavior", "auto", "important");
        copy.scrollTop = pane.scrollTop;
        copy.scrollLeft = pane.scrollLeft;
      });
    }
    const next = {
      id: ++nextId.current,
      location,
      entering: motion && !document.hidden,
    };
    frameRef.current = next;
    setFrame(next);
    // animationend normally settles the page; this is a bounded fail-safe for hidden tabs.
    if (next.entering)
      timer.current = setTimeout(() => finish(next.id), PAGE_DURATION + 80);
    else if (moveFocus.current)
      queueMicrotask(() =>
        document.getElementById("main-content")?.focus({ preventScroll: true }),
      );
  }, [location, motion, finish]);

  useLayoutEffect(() => {
    const settle = () => finish(frameRef.current.id);
    const visibility = () => {
      if (document.hidden) settle();
    };
    window.addEventListener("resize", settle, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener("resize", settle);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [finish]);

  return (
    <div className="quiet-route-stage">
      <QuietPage
        key={frame.id}
        frame={frame}
        motion={motion}
        pageRef={pageRef}
        finish={finish}
      >
        {children}
      </QuietPage>
      <div
        className="quiet-route-snapshot"
        ref={snapshotRef}
        aria-hidden="true"
        inert={true}
      />
    </div>
  );
}
