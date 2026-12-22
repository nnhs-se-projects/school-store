import Link from 'next/link';
import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';
import { fetchCart } from '@/app/lib/data/cart';
import { formatCurrency } from '@/app/lib/utils';
import CartTable from '@/app/ui/cart/cart-table';
import { storeButtonClass } from '@/app/ui/store/buttons';

export const metadata: Metadata = {
  title: 'Cart',
};

export default async function Page() {
  const user = await requireRole('student');
  const lines = await fetchCart(user.email);
  const totalCents = lines
    .filter((line) => line.problem !== 'removed')
    .reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
  const hasProblems = lines.some((line) => line.problem);

  return (
    <main className="flex flex-col gap-6">
      <h1 className={`${lusitana.className} text-2xl text-huskie-navy md:text-3xl`}>Your cart</h1>
      {lines.length === 0 ? (
        <p>
          Your cart is empty.{' '}
          <Link href="/#items" className="font-semibold text-huskie-navy underline">
            Go shopping
          </Link>
        </p>
      ) : (
        <>
          <CartTable lines={lines} />
          <div className="flex flex-col items-end gap-3">
            <p className="text-lg">
              Total: <span className="font-semibold">{formatCurrency(totalCents)}</span>
            </p>
            {hasProblems ? (
              <>
                <span className={storeButtonClass} aria-disabled="true">
                  Check out
                </span>
                <p className="text-sm text-red-600">Fix the items marked in red to check out.</p>
              </>
            ) : (
              <Link href="/cart/checkout" className={storeButtonClass}>
                Check out
              </Link>
            )}
          </div>
        </>
      )}
    </main>
  );
}
