// Almost Mine Plus: what is free, what is paid, and the price. Payment is not switched on yet.

export const PLUS_PRICE = '$4.99';
export const PLUS_PERIOD = 'month';

/** False until in-app purchases are set up in the stores. The Plus page then says it is free for now. */
export const PLUS_ON_SALE = false;

export const FREE_FEATURES = ['1 thing at a time'];

/** Only what works today. Add the widget, price drops and the summary here once they are ready. */
export const PLUS_FEATURES = ['As many things as you want', 'You pick which one fills first'];

/** Items the free plan holds. Not enforced while Plus is not on sale. */
export const FREE_ITEM_LIMIT = 1;

/** Adding one more item is a Plus feature once the free list is full. */
export function addNeedsPlus(itemCount: number): boolean {
  return itemCount >= FREE_ITEM_LIMIT;
}
