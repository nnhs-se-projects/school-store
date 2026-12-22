'use client';

import { updateCartQuantity } from '@/app/lib/actions/cart';
import { MAX_PER_CART_LINE } from '@/app/lib/definitions';

// A quantity menu that saves as soon as it changes.
export default function CartQuantity({
  itemId,
  size,
  quantity,
  available,
}: {
  itemId: string;
  size: string;
  quantity: number;
  available: number;
}) {
  const updateWithIds = updateCartQuantity.bind(null, itemId, size);
  const max = Math.min(available, MAX_PER_CART_LINE);
  const choices = Array.from({ length: max }, (_, i) => i + 1);
  const id = `quantity-${itemId}-${size}`;

  return (
    <form action={updateWithIds}>
      <label htmlFor={id} className="sr-only">
        Quantity
      </label>
      <select
        id={id}
        name="quantity"
        // A new key when the saved quantity changes resets the menu to it.
        key={quantity}
        defaultValue={quantity}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="rounded-md border border-gray-300 py-1 pl-2 text-sm"
      >
        {quantity > max && (
          <option value={quantity} disabled>
            {quantity} (too many)
          </option>
        )}
        {choices.map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    </form>
  );
}
