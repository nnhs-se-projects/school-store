import Link from 'next/link';
import { Suspense } from 'react';
import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';
import { fetchOrdersCount, ITEMS_PER_PAGE } from '@/app/lib/data/orders';
import Search from '@/app/ui/search';
import Pagination from '@/app/ui/pagination';
import OrdersTable from '@/app/ui/orders/orders-table';
import { DownloadXlsx } from '@/app/ui/orders/buttons';
import { OrdersTableSkeleton } from '@/app/ui/skeletons';

export const metadata: Metadata = {
  title: 'Completed orders',
};

export default async function Page(props: {
  searchParams?: Promise<{
    query?: string;
    page?: string;
  }>;
}) {
  await requireRole('volunteer');
  const searchParams = await props.searchParams;
  const query = searchParams?.query || '';
  const currentPage = Number(searchParams?.page) || 1;
  const totalPages = Math.ceil((await fetchOrdersCount('completed', query)) / ITEMS_PER_PAGE);

  return (
    <div className="w-full">
      <div className="flex w-full flex-wrap items-center justify-between gap-2">
        <h1 className={`${lusitana.className} text-2xl`}>Completed Orders</h1>
        <Link href="/dashboard/orders" className="text-sm text-blue-600 hover:underline">
          ← Pending orders
        </Link>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2 md:mt-8">
        <Search placeholder="Search by name, email or order number..." />
        <DownloadXlsx href="/api/export/orders?status=completed" />
      </div>
      <Suspense key={query + currentPage} fallback={<OrdersTableSkeleton />}>
        <OrdersTable status="completed" query={query} currentPage={currentPage} />
      </Suspense>
      <div className="mt-5 flex w-full justify-center">
        <Pagination totalPages={totalPages} />
      </div>
    </div>
  );
}
