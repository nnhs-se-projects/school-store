import Link from 'next/link';
import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Items',
};

export default async function Page() {
  await requireRole('admin');

  return (
    <main>
      <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>
        Items
      </h1>
      <p className="text-gray-600">Placeholder: built in phase 5 of the port.</p>
      <ul className="mt-4 list-disc pl-6">
        <li>
          <Link href="/dashboard/items/create" className="text-blue-600 underline">
            Create item
          </Link>
        </li>
        <li>
          <Link href="/dashboard/items/example/edit" className="text-blue-600 underline">
            Edit an example item
          </Link>
        </li>
      </ul>
    </main>
  );
}
