import Link from 'next/link';
import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';
import { fetchMyOrders } from '@/app/lib/data/orders';
import { fetchOrderablePickupDays } from '@/app/lib/data/pickup-windows';
import MyOrderCard from '@/app/ui/orders/my-order-card';

export const metadata: Metadata = {
  title: 'My orders',
};

export default async function Page() {
  const user = await requireRole('student');
  const [{ current, previous }, days] = await Promise.all([
    fetchMyOrders(user.email),
    fetchOrderablePickupDays(),
  ]);

  return (
    <main className="flex flex-col gap-8">
      <h1 className={`${lusitana.className} text-2xl text-huskie-navy md:text-3xl`}>My orders</h1>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Current orders</h2>
        {current.length === 0 ? (
          <p className="text-gray-600">
            You have no orders waiting for pickup.{' '}
            <Link href="/#items" className="font-semibold text-huskie-navy underline">
              Go shopping
            </Link>
          </p>
        ) : (
          current.map((order) => <MyOrderCard key={order._id} order={order} days={days} />)
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Previous orders</h2>
        {previous.length === 0 ? (
          <p className="text-gray-600">No previous orders.</p>
        ) : (
          previous.map((order) => <MyOrderCard key={order._id} order={order} days={days} />)
        )}
      </section>
    </main>
  );
}
