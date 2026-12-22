import { cancelMyOrder } from '@/app/lib/actions/orders';
import { Order, PickupDay } from '@/app/lib/definitions';
import { formatPickup } from '@/app/lib/pickup';
import ConfirmButton from '@/app/ui/confirm-button';
import ChangePickupForm from '@/app/ui/orders/change-pickup-form';
import OrderItems from '@/app/ui/orders/order-items';

// One order on "My orders". Orders that haven't been picked up can be moved
// to another pickup time or cancelled.
export default function MyOrderCard({ order, days }: { order: Order; days: PickupDay[] }) {
  const pending = order.status === 'pending';
  const cancelWithId = cancelMyOrder.bind(null, order._id);

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold text-huskie-navy">Order #{order.orderNumber}</h3>
        <span
          className={
            pending
              ? 'rounded-full bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-800'
              : 'rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800'
          }
        >
          {pending ? 'Ready for pickup' : 'Picked up'}
        </span>
      </div>
      <p className="text-sm">
        <span className="text-gray-600">Pickup:</span> {formatPickup(order.pickupStart, order.pickupEnd)}
      </p>
      <OrderItems lines={order.items} totalCents={order.totalCents} />
      {order.note && (
        <p className="text-sm">
          <span className="text-gray-600">Note:</span> {order.note}
        </p>
      )}
      {pending && (
        <div className="flex flex-col gap-3 border-t border-gray-100 pt-3">
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-huskie-navy">Change pickup time</summary>
            <div className="mt-3">
              <ChangePickupForm orderId={order._id} days={days} currentSlot={order.pickupStart} />
            </div>
          </details>
          <form action={cancelWithId}>
            <ConfirmButton
              message={`Cancel order #${order.orderNumber}? This can't be undone.`}
              className="text-sm text-red-600 underline hover:text-red-800"
            >
              Cancel order
            </ConfirmButton>
          </form>
        </div>
      )}
    </article>
  );
}
