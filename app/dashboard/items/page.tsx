import { Suspense } from 'react';
import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';
import { CreateItem } from '@/app/ui/items/buttons';
import ItemsTable from '@/app/ui/items/items-table';
import { OrdersTableSkeleton } from '@/app/ui/skeletons';

export const metadata: Metadata = {
  title: 'Items',
};

export default async function Page() {
  await requireRole('admin');

  return (
    <div className="w-full">
      <div className="flex w-full items-center justify-between">
        <h1 className={`${lusitana.className} text-2xl`}>Items</h1>
        <CreateItem />
      </div>
      <Suspense fallback={<OrdersTableSkeleton />}>
        <ItemsTable />
      </Suspense>
    </div>
  );
}
