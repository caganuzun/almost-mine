// Almost Mine Plus: what is free, what is paid, and the price. Payment is not switched on yet.

export const PLUS_PRICE = '$4.99';
export const PLUS_PERIOD = 'month';

/** False until in-app purchases are set up in the stores. The paywall then says "coming soon". */
export const PLUS_ON_SALE = false;

export const FREE_FEATURES = ['1 thing on your list', 'Shift timer', 'Log spends and skips'];

export const PLUS_FEATURES = [
  'Unlimited things on your list',
  'Put your list in any order',
  'Home screen widget',
  'Price drop alerts',
  'Monthly summary',
];

/** Items the free plan holds. Not enforced while Plus is not on sale. */
export const FREE_ITEM_LIMIT = 1;

/** Adding one more item is a Plus feature once the free list is full. */
export function addNeedsPlus(itemCount: number): boolean {
  return itemCount >= FREE_ITEM_LIMIT;
}
