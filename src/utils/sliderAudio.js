import {
  SLIDER_MIN_PRICE,
  SLIDER_MAX_PRICE,
} from "../../shared/slider-pricing.js";
export * from "../../shared/slider-pricing.js";

// Always open at the midpoint ($38), even when the price bounds change.
export const SLIDER_DEFAULT_PRICE = (SLIDER_MIN_PRICE + SLIDER_MAX_PRICE) / 2;
export const SLIDER_ORIGINAL_PRICE = 55;

// Each discrete dollar step plays a soft tick, from 400 Hz at $55 to 800 Hz at $21.
let sharedAudioContext = null;

export function computeSliderFrequency(
  price,
  minPrice = SLIDER_MIN_PRICE,
  maxPrice = SLIDER_MAX_PRICE,
) {
  const clamped = Math.min(maxPrice, Math.max(minPrice, Number(price) || 0));
  const progress = (maxPrice - clamped) / Math.max(1, maxPrice - minPrice);
  return Math.round((400 + progress * 400) * 100) / 100;
}

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext) {
    try {
      sharedAudioContext = new AudioCtx();
    } catch {
      return null;
    }
  }
  return sharedAudioContext;
}

export function playPriceSliderTick(
  price,
  minPrice = SLIDER_MIN_PRICE,
  maxPrice = SLIDER_MAX_PRICE,
) {
  const frequency = computeSliderFrequency(price, minPrice, maxPrice);
  if (typeof window !== "undefined") {
    const prevCount = window.__nfynytyLastTick?.count || 0;
    window.__nfynytyLastTick = {
      price,
      frequency,
      count: prevCount + 1,
      timestamp: Date.now(),
    };
  }
  const ctx = getAudioContext();
  if (!ctx) return frequency;

  try {
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(frequency, now);
    osc.frequency.exponentialRampToValueAtTime(frequency * 1.035, now + 0.018);

    // Muted, low-profile envelope (~48ms quick exponential decay, no click artifacts)
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.052);
  } catch {
    // Gracefully ignore audio errors if autoplay policy blocks non-gesture playback
  }
  return frequency;
}
