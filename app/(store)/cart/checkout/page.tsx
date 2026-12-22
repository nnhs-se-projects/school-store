import Link from 'next/link';
import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Checkout',
};

export default async function Page() {
  await requireRole('student');

  return (
    <main>
      <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>
        Checkout
      </h1>
      <p className="text-gray-600">Placeholder: built in phase 3 of the port.</p>
      <ul className="mt-4 list-disc pl-6">
        <li>
          <Link href="/cart/confirmation" className="text-blue-600 underline">
            Confirmation
          </Link>
        </li>
      </ul>
    </main>
  );
}
