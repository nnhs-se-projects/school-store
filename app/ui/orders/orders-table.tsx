import { fetchFilteredOrders } from '@/app/lib/data/orders';
import { OrderStatus } from '@/app/lib/definitions';
import { formatPickup } from '@/app/lib/pickup';
import { formatCurrency, formatDateToLocal } from '@/app/lib/utils';
import OrderItems from '@/app/ui/orders/order-items';
import { CheckOffOrder, DeleteOrder } from '@/app/ui/orders/buttons';

// The pending and completed order lists share this table.
export default async function OrdersTable({
  status,
  query,
  currentPage,
}: {
  status: OrderStatus;
  query: string;
  currentPage: number;
}) {
  const orders = await fetchFilteredOrders(status, query, currentPage);

  if (orders.length === 0) {
    return (
      <p className="mt-6 rounded-lg bg-gray-50 p-6 text-sm text-gray-600">
        {query ? `No ${status} orders match "${query}".` : `There are no ${status} orders.`}
      </p>
    );
  }

  return (
    <div className="mt-6 flow-root">
      <div className="overflow-x-auto rounded-lg bg-gray-50 p-2 md:pt-0">
        <table className="min-w-full text-gray-900">
          <thead className="text-left text-sm font-normal">
            <tr>
              <th scope="col" className="px-4 py-5 font-medium sm:pl-6">Order</th>
              <th scope="col" className="px-3 py-5 font-medium">Student</th>
              <th scope="col" className="px-3 py-5 font-medium">Pickup</th>
              <th scope="col" className="px-3 py-5 font-medium">Items</th>
              <th scope="col" className="px-3 py-5 font-medium">Total</th>
              <th scope="col" className="px-3 py-5 font-medium">Note</th>
              {status === 'completed' && (
                <th scope="col" className="px-3 py-5 font-medium">Checked off</th>
              )}
              <th scope="col" className="relative py-3 pl-6 pr-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white">
            {orders.map((order) => {
              const units = order.items.reduce((sum, line) => sum + line.quantity, 0);
              return (
                <tr key={order._id} className="border-b text-sm align-top last-of-type:border-none">
                  <td className="whitespace-nowrap py-3 pl-6 pr-3 font-semibold">#{order.orderNumber}</td>
                  <td className="min-w-40 px-3 py-3">
                    <p>{order.name}</p>
                    <p className="text-gray-500">{order.email}</p>
                  </td>
                  <td className="px-3 py-3">
                    <p>{formatPickup(order.pickupStart, order.pickupEnd)}</p>
                    {order.late && (
                      <span className="mt-1 inline-block rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                        Late
                      </span>
                    )}
                  </td>
                  <td className="min-w-40 px-3 py-3">
                    <details>
                      <summary className="cursor-pointer text-blue-600">
                        {units} {units === 1 ? 'item' : 'items'}
                      </summary>
                      <div className="mt-2">
                        <OrderItems lines={order.items} totalCents={order.totalCents} />
                      </div>
                    </details>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">{formatCurrency(order.totalCents)}</td>
                  <td className="max-w-xs px-3 py-3 text-gray-700">{order.note}</td>
                  {status === 'completed' && (
                    <td className="whitespace-nowrap px-3 py-3">
                      {order.completedAt ? formatDateToLocal(order.completedAt) : '—'}
                    </td>
                  )}
                  <td className="whitespace-nowrap py-3 pl-6 pr-3">
                    <div className="flex justify-end gap-2">
                      {status === 'pending' && <CheckOffOrder order={order} />}
                      <DeleteOrder order={order} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
