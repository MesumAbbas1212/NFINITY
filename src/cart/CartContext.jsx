import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  SLIDER_DEFAULT_PRICE,
  SLIDER_MAX_PRICE,
  SLIDER_MIN_PRICE,
} from "../utils/sliderAudio";

const STORAGE_KEY = "nfynyty_cart_v1";
const CartContext = createContext(null);

function normalizeIds(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const value of raw) {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

function normalizePrice(value) {
  const num = Math.round(Number(value));
  if (!Number.isFinite(num)) return SLIDER_DEFAULT_PRICE;
  return Math.min(SLIDER_MAX_PRICE, Math.max(SLIDER_MIN_PRICE, num));
}

function readStoredCart() {
  if (typeof window === "undefined") return [];
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? normalizeIds(JSON.parse(saved)) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [ids, setIds] = useState(readStoredCart);
  const [chosenPrice, setChosenPriceState] = useState(SLIDER_DEFAULT_PRICE);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {}
  }, [ids]);

  useEffect(() => {
    const sync = (event) => {
      if (event.key === STORAGE_KEY) setIds(readStoredCart());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const addItem = useCallback((productId) => {
    const id = Number(productId);
    if (!Number.isInteger(id) || id <= 0) return false;
    setIds((current) => (current.includes(id) ? current : [...current, id]));
    return true;
  }, []);
  const removeItem = useCallback((productId) => {
    const id = Number(productId);
    setIds((current) => current.filter((item) => item !== id));
  }, []);
  const retainAvailable = useCallback((availableIds) => {
    const allowed = new Set(normalizeIds(availableIds));
    setIds((current) => {
      const next = current.filter((id) => allowed.has(id));
      return next.length === current.length ? current : next;
    });
  }, []);
  const clearCart = useCallback(() => {
    setIds([]);
  }, []);
  const setChosenPrice = useCallback((value) => {
    setChosenPriceState((prev) => {
      const resolved = typeof value === "function" ? value(prev) : value;
      return normalizePrice(resolved);
    });
  }, []);
  const hasItem = useCallback((id) => ids.includes(Number(id)), [ids]);

  const value = useMemo(
    () => ({
      ids,
      count: ids.length,
      chosenPrice,
      setChosenPrice,
      addItem,
      removeItem,
      retainAvailable,
      clearCart,
      hasItem,
    }),
    [
      ids,
      chosenPrice,
      setChosenPrice,
      addItem,
      removeItem,
      retainAvailable,
      clearCart,
      hasItem,
    ],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
