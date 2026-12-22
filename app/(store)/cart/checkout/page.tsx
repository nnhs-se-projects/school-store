import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';
import { fetchCart } from '@/app/lib/data/cart';
import { fetchOrderablePickupDays } from '@/app/lib/data/pickup-windows';
import CheckoutForm from '@/app/ui/cart/checkout-form';
import OrderItems from '@/app/ui/orders/order-items';

export const metadata: Metadata = {
  title: 'Checkout',
};

export default async function Page() {
  const user = await requireRole('student');
  const [lines, days] = await Promise.all([fetchCart(user.email), fetchOrderablePickupDays()]);
  if (lines.length === 0) {
    redirect('/cart');
  }
  const hasProblems = lines.some((line) => line.problem);
  const totalCents = lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);

  return (
    <main className="grid gap-10 md:grid-cols-2">
      <section className="flex flex-col gap-4">
        <h1 className={`${lusitana.className} text-2xl text-huskie-navy md:text-3xl`}>Checkout</h1>
        {hasProblems ? (
          <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
            Some items in your cart have changed.{' '}
            <Link href="/cart" className="font-semibold underline">
              Review your cart
            </Link>{' '}
            before checking out.
          </p>
        ) : (
          <CheckoutForm days={days} />
        )}
      </section>
      <section className="flex flex-col gap-3 rounded-lg bg-gray-50 p-6">
        <h2 className="font-semibold">Order summary</h2>
        <OrderItems
          lines={lines.map((line) => ({ ...line, unitPriceCents: line.priceCents }))}
          totalCents={totalCents}
        />
        <Link href="/cart" className="text-sm text-huskie-navy underline">
          Edit your cart
        </Link>
      </section>
    </main>
  );
}
