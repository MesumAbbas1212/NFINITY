// The cart and both checkout endpoints use the same whole-dollar pricing rules.
export const SLIDER_MIN_PRICE = 21;
export const SLIDER_MAX_PRICE = 55;
export const SLIDER_SPECIAL_DISCOUNT = 6;

export function sliderNetUsd(chosenPriceUsd) {
  const discountActive = chosenPriceUsd <= SLIDER_MIN_PRICE;
  const base = discountActive
    ? chosenPriceUsd - SLIDER_SPECIAL_DISCOUNT
    : chosenPriceUsd;
  return Math.max(10, base);
}
