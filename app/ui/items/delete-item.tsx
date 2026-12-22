'use client';

import { useActionState } from 'react';
import { TrashIcon } from '@heroicons/react/24/outline';
import { deleteItem, DeleteItemState } from '@/app/lib/actions/items';
import ConfirmButton from '@/app/ui/confirm-button';

// Items in pending orders can't be deleted; the button is disabled and the
// action refuses too (orders may have been placed since the page loaded).
export default function DeleteItem({ id, name, inPendingOrders }: { id: string; name: string; inPendingOrders: boolean }) {
  const initialState: DeleteItemState = { message: null };
  const deleteItemWithId = deleteItem.bind(null, id);
  const [state, formAction] = useActionState(deleteItemWithId, initialState);

  return (
    <form action={formAction} className="flex flex-col items-end">
      <ConfirmButton
        message={`Delete "${name}"? This can't be undone.`}
        disabled={inPendingOrders}
        className="rounded-md border p-2 text-red-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-30"
        title={inPendingOrders ? 'In pending orders, so it can’t be deleted yet' : 'Delete'}
      >
        <span className="sr-only">Delete {name}</span>
        <TrashIcon className="w-5" />
      </ConfirmButton>
      <div aria-live="polite" aria-atomic="true">
        {state.message && <p className="mt-1 max-w-48 text-right text-xs text-red-600">{state.message}</p>}
      </div>
    </form>
  );
}
