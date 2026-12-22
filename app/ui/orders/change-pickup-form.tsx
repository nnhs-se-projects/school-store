'use client';

import { useActionState } from 'react';
import { changeMyPickupTime, ChangePickupState } from '@/app/lib/actions/orders';
import { PickupDay } from '@/app/lib/definitions';
import PickupTimePicker from '@/app/ui/cart/pickup-time-picker';
import { storeSecondaryButtonClass } from '@/app/ui/store/buttons';

export default function ChangePickupForm({
  orderId,
  days,
  currentSlot,
}: {
  orderId: string;
  days: PickupDay[];
  currentSlot: string;
}) {
  const initialState: ChangePickupState = { message: null, errors: {} };
  const changeWithId = changeMyPickupTime.bind(null, orderId);
  const [state, formAction, isPending] = useActionState(changeWithId, initialState);

  if (days.length === 0) {
    return <p className="text-sm text-gray-600">No other pickup times are open in the next two weeks.</p>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <PickupTimePicker
        days={days}
        name="slot"
        idPrefix={`pickup-${orderId}`}
        defaultSlot={currentSlot}
        errors={state.errors?.slot}
      />
      <button type="submit" disabled={isPending} className={`${storeSecondaryButtonClass} self-start`}>
        {isPending ? 'Saving…' : 'Save new pickup time'}
      </button>
      <div aria-live="polite" aria-atomic="true">
        {state.message && (
          <p className={state.changed ? 'text-sm text-green-700' : 'text-sm text-red-500'}>{state.message}</p>
        )}
      </div>
    </form>
  );
}
