'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/app/ui/button';
import { createPickupWindow, WindowState } from '@/app/lib/actions/pickup-windows';

export default function AddWindowForm({ defaultDate }: { defaultDate: string }) {
  const initialState: WindowState = { message: null, errors: {} };
  const [state, formAction, isPending] = useActionState(createPickupWindow, initialState);
  const [date, setDate] = useState(defaultDate);
  const [open, setOpen] = useState('10:30');
  const [close, setClose] = useState('12:00');

  const fieldErrors = [...(state.errors?.date ?? []), ...(state.errors?.open ?? []), ...(state.errors?.close ?? [])];

  return (
    <form action={formAction} className="rounded-md bg-gray-50 p-4 md:p-6">
      <h2 className="mb-3 font-medium">Add a pickup time</h2>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="new-date" className="mb-1 block text-sm">Date</label>
          <input id="new-date" name="date" type="date" value={date} onChange={(e) => setDate(e.target.value)}
            aria-describedby="new-window-error" className="rounded-md border border-gray-200 py-2 px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="new-open" className="mb-1 block text-sm">Opens</label>
          <input id="new-open" name="open" type="time" value={open} onChange={(e) => setOpen(e.target.value)}
            aria-describedby="new-window-error" className="rounded-md border border-gray-200 py-2 px-3 text-sm" />
        </div>
        <div>
          <label htmlFor="new-close" className="mb-1 block text-sm">Closes</label>
          <input id="new-close" name="close" type="time" value={close} onChange={(e) => setClose(e.target.value)}
            aria-describedby="new-window-error" className="rounded-md border border-gray-200 py-2 px-3 text-sm" />
        </div>
        <Button type="submit" disabled={isPending} aria-disabled={isPending}>
          {isPending ? 'Adding…' : 'Add'}
        </Button>
      </div>
      <div id="new-window-error" aria-live="polite" aria-atomic="true">
        {fieldErrors.map((error) => (
          <p className="mt-2 text-sm text-red-500" key={error}>{error}</p>
        ))}
        {state.message && !fieldErrors.length && (
          <p className={state.done ? 'mt-2 text-sm text-green-700' : 'mt-2 text-sm text-red-500'}>{state.message}</p>
        )}
      </div>
    </form>
  );
}
