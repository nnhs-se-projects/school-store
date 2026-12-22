import { MinusIcon, PlusIcon } from '@heroicons/react/24/outline';
import { adjustStock } from '@/app/lib/actions/inventory';

// The - and + buttons next to an item size's stock.
export function AdjustStock({
  itemId,
  itemName,
  size,
  label: sizeLabel,
  stock,
}: {
  itemId: string;
  itemName: string;
  size: string; // the stored size name
  label: string; // what to call the size; '' for one-size items
  stock: number;
}) {
  const removeOne = adjustStock.bind(null, itemId, size, -1);
  const addOne = adjustStock.bind(null, itemId, size, 1);
  const label = `${itemName}${sizeLabel ? ` (${sizeLabel})` : ''}`;
  return (
    <div className="flex items-center gap-2">
      <form action={removeOne}>
        <button
          disabled={stock === 0}
          className="rounded-md border p-1 hover:bg-gray-100 disabled:opacity-30"
          title="Remove one"
        >
          <span className="sr-only">Remove one {label}</span>
          <MinusIcon className="w-4" />
        </button>
      </form>
      <span className="w-8 text-center font-semibold tabular-nums">{stock}</span>
      <form action={addOne}>
        <button className="rounded-md border p-1 hover:bg-gray-100" title="Add one">
          <span className="sr-only">Add one {label}</span>
          <PlusIcon className="w-4" />
        </button>
      </form>
    </div>
  );
}
