'use client';

import { useActionState, useState } from 'react';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import {
  deletePickupWindow,
  updatePickupWindow,
  WindowConflict,
  WindowState,
} from '@/app/lib/actions/pickup-windows';

// One pickup window: change its times or delete it. If pending orders are
// booked in the time being removed, the action returns them instead of making
// the change, and this shows them with a button to go ahead anyway.
export default function WindowRow({ id, open: initialOpen, close: initialClose }: { id: string; open: string; close: string }) {
  const initialState: WindowState = { message: null, errors: {} };
  const [saveState, saveAction, saving] = useActionState(updatePickupWindow.bind(null, id), initialState);
  const [deleteState, deleteAction, deleting] = useActionState(deletePickupWindow.bind(null, id), initialState);
  const [open, setOpen] = useState(initialOpen);
  const [close, setClose] = useState(initialClose);

  // Whichever action ran last decides what to show.
  const [last, setLast] = useState<'save' | 'delete'>('save');
  const state = last === 'save' ? saveState : deleteState;
  const conflicts: WindowConflict[] | undefined = state.conflicts;
  const errors = [...(state.errors?.open ?? []), ...(state.errors?.close ?? [])];
  const busy = saving || deleting;

  // "Anyway" re-runs the same action with confirm=true. (React doesn't send a
  // submit button's own name and value, so add the field here.)
  const runAnyway = (formData: FormData) => {
    formData.set('confirm', 'true');
    if (last === 'save') saveAction(formData);
    else deleteAction(formData);
  };

  return (
    // Each button records which action it runs (pressing Enter "clicks" Save).
    <form action={saveAction} className="rounded-md border border-gray-200 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`open-${id}`} className="sr-only">Opens</label>
        <input id={`open-${id}`} name="open" type="time" value={open} onChange={(e) => setOpen(e.target.value)}
          className="rounded-md border border-gray-200 py-1 px-2 text-sm" />
        <span aria-hidden="true">–</span>
        <label htmlFor={`close-${id}`} className="sr-only">Closes</label>
        <input id={`close-${id}`} name="close" type="time" value={close} onChange={(e) => setClose(e.target.value)}
          className="rounded-md border border-gray-200 py-1 px-2 text-sm" />
        <button type="submit" disabled={busy} onClick={() => setLast('save')}
          className="rounded-md bg-blue-600 px-3 py-1 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50">
          Save
        </button>
        <button type="submit" formAction={deleteAction} disabled={busy} onClick={() => setLast('delete')}
          className="rounded-md border px-3 py-1 text-sm text-red-700 hover:bg-gray-100 disabled:opacity-50">
          Delete
        </button>
      </div>

      <div aria-live="polite" aria-atomic="true">
        {errors.map((error) => (
          <p className="mt-2 text-sm text-red-500" key={error}>{error}</p>
        ))}
        {state.message && !errors.length && !conflicts && (
          <p className={state.done ? 'mt-2 text-sm text-green-700' : 'mt-2 text-sm text-red-500'}>{state.message}</p>
        )}
      </div>

      {conflicts && conflicts.length > 0 && (
        <div role="alert" className="mt-3 rounded-md border border-orange-300 bg-orange-50 p-3 text-sm">
          <p className="flex items-center gap-2 font-medium text-orange-900">
            <ExclamationTriangleIcon className="w-5" /> {state.message}
          </p>
          <ul className="my-2 list-disc pl-6">
            {conflicts.map((order) => (
              <li key={order.orderId}>
                #{order.orderNumber} {order.name} ({order.email}), {order.pickup}
              </li>
            ))}
          </ul>
          <p className="mb-2">
            {last === 'save' ? 'Saving' : 'Deleting'} anyway cancels {conflicts.length === 1 ? 'this order' : 'these orders'} and emails{' '}
            {conflicts.length === 1 ? 'the student' : 'the students'}. Stock isn&apos;t changed.
          </p>
          {conflicts.map((order) => (
            <input key={order.orderId} type="hidden" name="confirmedOrder" value={order.orderId} />
          ))}
          <button
            type="submit"
            formAction={runAnyway}
            disabled={busy}
            className="rounded-md bg-red-700 px-3 py-1 font-medium text-white hover:bg-red-600 disabled:opacity-50"
          >
            Cancel {conflicts.length === 1 ? 'the order' : `${conflicts.length} orders`} and {last === 'save' ? 'save' : 'delete'} anyway
          </button>
        </div>
      )}
    </form>
  );
}
