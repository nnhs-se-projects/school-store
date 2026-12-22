import Image from 'next/image';
import { PhotoIcon } from '@heroicons/react/24/outline';
import { fetchItems } from '@/app/lib/data/items';
import { ONE_SIZE } from '@/app/lib/definitions';
import { formatCurrency } from '@/app/lib/utils';
import { UpdateItem } from '@/app/ui/items/buttons';
import DeleteItem from '@/app/ui/items/delete-item';

export default async function ItemsTable() {
  const items = await fetchItems();

  if (items.length === 0) {
    return <p className="mt-6 rounded-lg bg-gray-50 p-6 text-sm text-gray-600">There are no items yet.</p>;
  }

  return (
    <div className="mt-6 overflow-x-auto rounded-lg bg-gray-50 p-2 md:pt-0">
      <table className="min-w-full text-sm text-gray-900">
        <thead className="text-left">
          <tr>
            <th scope="col" className="px-4 py-5 font-medium sm:pl-6">Item</th>
            <th scope="col" className="px-3 py-5 font-medium">Price</th>
            <th scope="col" className="px-3 py-5 font-medium">Sizes (in stock)</th>
            <th scope="col" className="relative py-3 pl-6 pr-3">
              <span className="sr-only">Edit</span>
            </th>
          </tr>
        </thead>
        <tbody className="bg-white">
          {items.map((item) => {
            const inPendingOrders = item.sizes.some((size) => size.reserved > 0);
            return (
              <tr key={item._id} className="border-b align-middle last-of-type:border-none">
                <td className="py-3 pl-6 pr-3">
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-md bg-gray-100">
                      {item.imageUrl ? (
                        <Image src={item.imageUrl} alt="" fill sizes="48px" className="object-cover" />
                      ) : (
                        <PhotoIcon className="m-3 w-6 text-gray-300" />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      {inPendingOrders && <p className="text-xs text-orange-700">In pending orders</p>}
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-3">{formatCurrency(item.priceCents)}</td>
                <td className="px-3 py-3">
                  {item.sizes.map((size) => `${size.name === ONE_SIZE ? 'One size' : size.name} (${size.stock})`).join(', ')}
                </td>
                <td className="py-3 pl-6 pr-3">
                  <div className="flex items-start justify-end gap-2">
                    <UpdateItem id={item._id} name={item.name} />
                    <DeleteItem id={item._id} name={item.name} inPendingOrders={inPendingOrders} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
