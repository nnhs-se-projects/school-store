import { Metadata } from 'next';
import { requireRole } from '@/app/lib/session';
import Breadcrumbs from '@/app/ui/breadcrumbs';
import ItemForm from '@/app/ui/items/item-form';

export const metadata: Metadata = {
  title: 'Create item',
};

export default async function Page() {
  await requireRole('admin');

  return (
    <main>
      <Breadcrumbs
        breadcrumbs={[
          { label: 'Items', href: '/dashboard/items' },
          { label: 'Create Item', href: '/dashboard/items/create', active: true },
        ]}
      />
      <ItemForm />
    </main>
  );
}
