'use client';

import { useActionState, useState } from 'react';
import { placeOrder, PlaceOrderState } from '@/app/lib/actions/orders';
import { PickupDay } from '@/app/lib/definitions';
import PickupTimePicker from '@/app/ui/cart/pickup-time-picker';
import { StoreButton } from '@/app/ui/store/buttons';

export default function CheckoutForm({ days }: { days: PickupDay[] }) {
  const initialState: PlaceOrderState = { message: null, errors: {} };
  const [state, formAction, isPending] = useActionState(placeOrder, initialState);
  // Controlled fields keep what the student typed if the order is refused.
  const [note, setNote] = useState('');
  const [payInCash, setPayInCash] = useState(false);

  if (days.length === 0) {
    return (
      <p className="rounded-lg bg-gray-50 p-4">
        There are no pickup times open in the next two weeks, so orders can&apos;t be placed right
        now. Please check back later.
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <PickupTimePicker days={days} name="slot" idPrefix="pickup" errors={state.errors?.slot} />

      <div>
        <label htmlFor="note" className="mb-1 block text-sm font-medium">
          Note for the store (optional)
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          maxLength={500}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          aria-describedby="note-error"
          className="block w-full rounded-md border border-gray-300 p-2 text-sm"
        />
        <div id="note-error" aria-live="polite" aria-atomic="true">
          {state.errors?.note?.map((error) => (
            <p className="mt-2 text-sm text-red-500" key={error}>
              {error}
            </p>
          ))}
        </div>
      </div>

      <div>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name="payInCash"
            checked={payInCash}
            onChange={(event) => setPayInCash(event.target.checked)}
            required
            aria-describedby="payInCash-error"
            className="mt-0.5"
          />
          <span>I will pay in cash, and bring my school ID, when I pick up my order.</span>
        </label>
        <div id="payInCash-error" aria-live="polite" aria-atomic="true">
          {state.errors?.payInCash?.map((error) => (
            <p className="mt-2 text-sm text-red-500" key={error}>
              {error}
            </p>
          ))}
        </div>
      </div>

      <StoreButton type="submit" disabled={isPending} className="self-start">
        {isPending ? 'Placing your order…' : 'Place order'}
      </StoreButton>
      <div aria-live="polite" aria-atomic="true">
        {state.message && <p className="text-sm text-red-500">{state.message}</p>}
      </div>
    </form>
  );
}
