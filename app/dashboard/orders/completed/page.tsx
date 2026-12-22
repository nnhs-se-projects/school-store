import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Completed orders',
};

export default async function Page() {
  await requireRole('volunteer');

  return (
    <main>
      <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>
        Completed orders
      </h1>
      <p className="text-gray-600">Placeholder: built in phase 4 of the port.</p>
    </main>
  );
}
