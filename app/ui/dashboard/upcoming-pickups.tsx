import Link from 'next/link';
import clsx from 'clsx';
import { ArrowPathIcon } from '@heroicons/react/24/outline';
import { lusitana } from '@/app/ui/fonts';
import { fetchUpcomingPickups } from '@/app/lib/data/orders';
import { formatPickup } from '@/app/lib/pickup';

export default async function UpcomingPickups() {
  const orders = await fetchUpcomingPickups(6);

  return (
    <div className="flex w-full flex-col">
      <h2 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>Upcoming Pickups</h2>
      <div className="flex grow flex-col justify-between rounded-xl bg-gray-50 p-4">
        <div className="bg-white px-6">
          {orders.length === 0 && <p className="py-4 text-sm text-gray-500">No orders are waiting for pickup.</p>}
          {orders.map((order, i) => {
            const units = order.items.reduce((sum, line) => sum + line.quantity, 0);
            return (
              <div
                key={order._id}
                className={clsx('flex flex-row items-center justify-between gap-4 py-4', { 'border-t': i !== 0 })}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold md:text-base">
                    #{order.orderNumber} · {order.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    {formatPickup(order.pickupStart, order.pickupEnd)} · {units} {units === 1 ? 'item' : 'items'}
                  </p>
                </div>
                {order.late && (
                  <span className="shrink-0 rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                    Late
                  </span>
                )}
              </div>
            );
          })}
        </div>
        <div className="flex items-center justify-between pb-2 pt-6">
          <div className="flex items-center">
            <ArrowPathIcon className="h-5 w-5 text-gray-500" />
            <h3 className="ml-2 text-sm text-gray-500">Updated just now</h3>
          </div>
          <Link href="/dashboard/orders" className="text-sm text-blue-600 hover:underline">
            All pending orders
          </Link>
        </div>
      </div>
    </div>
  );
}
