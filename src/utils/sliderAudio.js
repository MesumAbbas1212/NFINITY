// Soft, muted Web Audio API pitch-scaled tick feedback for the "You Choose the Price" slider.
// Triggers strictly on discrete integer dollar increments/decrements, scaling smoothly from
// 400Hz (at max price $55) upward to 800Hz (at min price $15) as price is reduced.

export const SLIDER_MIN_PRICE = 15;
export const SLIDER_MAX_PRICE = 55;
export const SLIDER_DEFAULT_PRICE = 35;
export const SLIDER_ORIGINAL_PRICE = 55;
export const SLIDER_SPECIAL_DISCOUNT = 5;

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
