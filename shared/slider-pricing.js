// The cart and both checkout endpoints use the same whole-dollar pricing rules.
export const SLIDER_MIN_PRICE = 21;
export const SLIDER_MAX_PRICE = 55;
export const SLIDER_SPECIAL_DISCOUNT = 6;

export function sliderNetUsd(chosenPriceUsd) {
  return Math.max(10, chosenPriceUsd - SLIDER_SPECIAL_DISCOUNT);
}
