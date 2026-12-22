import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { CheckCircleIcon } from '@heroicons/react/24/outline';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';
import { fetchMyOrderByNumber } from '@/app/lib/data/orders';
import { formatPickup } from '@/app/lib/pickup';
import OrderItems from '@/app/ui/orders/order-items';
import { storeButtonClass, storeSecondaryButtonClass } from '@/app/ui/store/buttons';

export const metadata: Metadata = {
  title: 'Order placed',
};

export default async function Page(props: { searchParams?: Promise<{ order?: string }> }) {
  const user = await requireRole('student');
  const searchParams = await props.searchParams;
  const orderNumber = Number(searchParams?.order);
  const order = Number.isInteger(orderNumber) ? await fetchMyOrderByNumber(user.email, orderNumber) : null;
  if (!order) {
    notFound();
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5">
      <div className="flex items-center gap-3">
        <CheckCircleIcon className="w-10 text-green-600" />
        <h1 className={`${lusitana.className} text-2xl text-huskie-navy md:text-3xl`}>
          Thank you for your order!
        </h1>
      </div>
      <p className="text-lg">
        Your order number is <strong>#{order.orderNumber}</strong>.
      </p>
      <p>
        Pick it up <strong>{formatPickup(order.pickupStart, order.pickupEnd)}</strong>. Please bring cash
        and your school ID. We&apos;ve emailed a confirmation to {order.email}.
      </p>
      <div className="rounded-lg bg-gray-50 p-6">
        <OrderItems lines={order.items} totalCents={order.totalCents} />
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/orders" className={storeButtonClass}>
          View my orders
        </Link>
        <Link href="/" className={storeSecondaryButtonClass}>
          Back to the store
        </Link>
      </div>
    </main>
  );
}
