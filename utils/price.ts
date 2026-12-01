// A gig can show an optional guide price ("Starting from ₦15,000").
// Without one, the price is agreed between client and provider in chat.
export function formatNaira(amount: number): string {
  return '₦' + Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function priceLabel(startingPrice?: number | null): string {
  return startingPrice == null ? 'Price negotiable' : `Starting from ${formatNaira(startingPrice)}`;
}
