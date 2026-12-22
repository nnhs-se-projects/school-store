import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Order placed',
};

export default async function Page() {
  await requireRole('student');

  return (
    <main>
      <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>
        Order placed
      </h1>
      <p className="text-gray-600">Placeholder: built in phase 3 of the port.</p>
    </main>
  );
}
