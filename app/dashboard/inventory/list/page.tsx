import Link from 'next/link';
import { Suspense } from 'react';
import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';
import { storeToday, formatDay } from '@/app/lib/pickup';
import StockTable from '@/app/ui/inventory/stock-table';
import PrintButton from '@/app/ui/inventory/print-button';
import { DownloadXlsx } from '@/app/ui/orders/buttons';
import { OrdersTableSkeleton } from '@/app/ui/skeletons';

export const metadata: Metadata = {
  title: 'Inventory list',
};

export default async function Page() {
  await requireRole('volunteer');

  return (
    <div className="w-full">
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <h1 className={`${lusitana.className} text-2xl`}>Inventory List</h1>
        <Link href="/dashboard/inventory" className="text-sm text-blue-600 hover:underline print:hidden">
          ← Adjust stock
        </Link>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-sm text-gray-600">As of {formatDay(storeToday())}</p>
        <div className="flex gap-2">
          <PrintButton />
          <DownloadXlsx href="/api/export/inventory" />
        </div>
      </div>
      <Suspense fallback={<OrdersTableSkeleton />}>
        <StockTable editable={false} />
      </Suspense>
    </div>
  );
}
