import Link from 'next/link';
import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Orders',
};

export default async function Page() {
  await requireRole('volunteer');

  return (
    <main>
      <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>
        Pending orders
      </h1>
      <p className="text-gray-600">Placeholder: built in phase 4 of the port.</p>
      <ul className="mt-4 list-disc pl-6">
        <li>
          <Link href="/dashboard/orders/completed" className="text-blue-600 underline">
            Completed orders
          </Link>
        </li>
      </ul>
    </main>
  );
}
