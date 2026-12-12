import { useSyncExternalStore } from "react";

let preference;
function mediaQuery() {
  if (typeof window === "undefined" || !window.matchMedia) return null;
  return (preference ??= window.matchMedia(
    "(prefers-reduced-motion: no-preference)",
  ));
}
export function motionAllowed() {
  return mediaQuery()?.matches ?? false;
}
function subscribe(callback) {
  const query = mediaQuery();
  if (!query) return () => {};
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
export function useMotionAllowed() {
  return useSyncExternalStore(subscribe, motionAllowed, () => false);
}
