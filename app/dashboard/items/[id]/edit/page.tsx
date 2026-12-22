import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import { fetchItemById } from '@/app/lib/data/items';
import Breadcrumbs from '@/app/ui/breadcrumbs';
import ItemForm from '@/app/ui/items/item-form';

export const metadata: Metadata = {
  title: 'Edit item',
};

export default async function Page(props: { params: Promise<{ id: string }> }) {
  await requireRole('admin');
  const params = await props.params;
  const id = params.id;
  const item = await fetchItemById(id);

  if (!item) {
    notFound();
  }

  return (
    <main>
      <Breadcrumbs
        breadcrumbs={[
          { label: 'Items', href: '/dashboard/items' },
          { label: 'Edit Item', href: `/dashboard/items/${id}/edit`, active: true },
        ]}
      />
      <ItemForm item={item} />
    </main>
  );
}
