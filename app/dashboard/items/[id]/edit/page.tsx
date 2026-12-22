import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';

export const metadata: Metadata = {
  title: 'Edit item',
};

export default async function Page(props: { params: Promise<{ id: string }> }) {
  await requireRole('admin');
  const params = await props.params;
  const id = params.id;

  return (
    <main>
      <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>
        Edit item {id}
      </h1>
      <p className="text-gray-600">Placeholder: built in phase 5 of the port.</p>
    </main>
  );
}
