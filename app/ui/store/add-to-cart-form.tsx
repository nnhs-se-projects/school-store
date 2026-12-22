'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { addToCart, AddToCartState } from '@/app/lib/actions/cart';
import { ItemSize, MAX_PER_CART_LINE, ONE_SIZE } from '@/app/lib/definitions';
import { StoreButton } from '@/app/ui/store/buttons';

// `inCart` is how many of each size the student already has in their cart.
export default function AddToCartForm({
  itemId,
  sizes,
  inCart,
}: {
  itemId: string;
  sizes: ItemSize[];
  inCart: Record<string, number>;
}) {
  const initialState: AddToCartState = { message: null, errors: {} };
  const addToCartWithId = addToCart.bind(null, itemId);
  const [state, formAction, isPending] = useActionState(addToCartWithId, initialState);

  // How many more of a size the student can add: what's available, at most
  // MAX_PER_CART_LINE in the cart altogether.
  const canAdd = (size: string) => {
    const available = sizes.find((s) => s.name === size)?.available ?? 0;
    return Math.max(0, Math.min(available, MAX_PER_CART_LINE) - (inCart[size] ?? 0));
  };
  const [size, setSize] = useState(
    sizes.find((s) => canAdd(s.name) > 0)?.name ?? sizes[0]?.name ?? ONE_SIZE,
  );
  const [quantity, setQuantity] = useState(1);
  const max = canAdd(size);
  const oneSize = sizes.length === 1 && sizes[0].name === ONE_SIZE;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {oneSize ? (
        <input type="hidden" name="size" value={size} />
      ) : (
        <div>
          <label htmlFor="size" className="mb-1 block text-sm font-medium">
            Size
          </label>
          <select
            id="size"
            name="size"
            value={size}
            onChange={(event) => {
              setSize(event.target.value);
              setQuantity(1);
            }}
            aria-describedby="size-error"
            className="block w-full rounded-md border border-gray-300 py-2 pl-3 text-sm"
          >
            {sizes.map((s) => {
              const left = canAdd(s.name);
              return (
                <option key={s.name} value={s.name} disabled={left === 0}>
                  {s.name}
                  {left === 0 ? ((inCart[s.name] ?? 0) > 0 ? ' (all in your cart)' : ' (out of stock)') : ''}
                </option>
              );
            })}
          </select>
          <div id="size-error" aria-live="polite" aria-atomic="true">
            {state.errors?.size?.map((error) => (
              <p className="mt-2 text-sm text-red-500" key={error}>
                {error}
              </p>
            ))}
          </div>
        </div>
      )}

      <div>
        <label htmlFor="quantity" className="mb-1 block text-sm font-medium">
          Quantity
        </label>
        <select
          id="quantity"
          name="quantity"
          // After an add, fewer may be left than the last choice.
          value={Math.min(quantity, max)}
          onChange={(event) => setQuantity(Number(event.target.value))}
          disabled={max === 0}
          aria-describedby="quantity-error"
          className="block w-32 rounded-md border border-gray-300 py-2 pl-3 text-sm disabled:bg-gray-100"
        >
          {max === 0 ? (
            <option value={0}>0</option>
          ) : (
            Array.from({ length: max }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))
          )}
        </select>
        <div id="quantity-error" aria-live="polite" aria-atomic="true">
          {state.errors?.quantity?.map((error) => (
            <p className="mt-2 text-sm text-red-500" key={error}>
              {error}
            </p>
          ))}
        </div>
      </div>

      <StoreButton type="submit" disabled={max === 0 || isPending} className="self-start">
        {max === 0 ? 'Out of stock' : isPending ? 'Adding…' : 'Add to cart'}
      </StoreButton>

      <div aria-live="polite" aria-atomic="true">
        {state.message && (
          <p className={state.added ? 'text-sm text-green-700' : 'text-sm text-red-500'}>
            {state.message}{' '}
            {state.added && (
              <Link href="/cart" className="font-semibold underline">
                View your cart
              </Link>
            )}
          </p>
        )}
      </div>
    </form>
  );
}
