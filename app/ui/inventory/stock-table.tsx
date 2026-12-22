import { fetchItems } from '@/app/lib/data/items';
import { ONE_SIZE } from '@/app/lib/definitions';
import { AdjustStock } from '@/app/ui/inventory/buttons';

// Every item size: units on hand (with - and +, or read-only), units in
// pending orders, and what's left to order.
export default async function StockTable({ editable }: { editable: boolean }) {
  const items = await fetchItems();

  if (items.length === 0) {
    return <p className="mt-6 rounded-lg bg-gray-50 p-6 text-sm text-gray-600">There are no items yet.</p>;
  }

  return (
    <div className="mt-6 overflow-x-auto rounded-lg bg-gray-50 p-2 print:bg-white print:p-0">
      <table className="min-w-full text-sm text-gray-900">
        <thead className="text-left">
          <tr>
            <th scope="col" className="px-4 py-4 font-medium sm:pl-6">Item</th>
            <th scope="col" className="px-3 py-4 font-medium">Size</th>
            <th scope="col" className="px-3 py-4 font-medium">In stock</th>
            <th scope="col" className="px-3 py-4 font-medium">In pending orders</th>
            <th scope="col" className="px-3 py-4 font-medium">Available</th>
          </tr>
        </thead>
        <tbody className="bg-white">
          {items.map((item) =>
            item.sizes.map((size, i) => (
              <tr key={`${item._id}|${size.name}`} className={i === 0 ? 'border-t-2 border-gray-200' : 'border-t border-gray-100'}>
                <td className="py-2 pl-6 pr-3 font-semibold">{i === 0 ? item.name : ''}</td>
                <td className="px-3 py-2">{size.name === ONE_SIZE ? 'One size' : size.name}</td>
                <td className="px-3 py-2">
                  {editable ? (
                    <AdjustStock
                      itemId={item._id}
                      itemName={item.name}
                      size={size.name}
                      label={size.name === ONE_SIZE ? '' : size.name}
                      stock={size.stock}
                    />
                  ) : (
                    <span className="font-semibold tabular-nums">{size.stock}</span>
                  )}
                </td>
                <td className="px-3 py-2 tabular-nums">{size.reserved}</td>
                <td className={size.available === 0 ? 'px-3 py-2 font-semibold text-red-600 tabular-nums' : 'px-3 py-2 tabular-nums'}>
                  {size.available}
                </td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}
