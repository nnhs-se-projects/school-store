import { Suspense } from 'react';
import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';
import CardWrapper from '@/app/ui/dashboard/cards';
import UpcomingPickups from '@/app/ui/dashboard/upcoming-pickups';
import { CardsSkeleton, UpcomingPickupsSkeleton } from '@/app/ui/skeletons';

export const metadata: Metadata = {
  title: 'Dashboard',
};

export default async function Page() {
  await requireRole('volunteer');

  return (
    <main>
      <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>Dashboard</h1>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Suspense fallback={<CardsSkeleton />}>
          <CardWrapper />
        </Suspense>
      </div>
      <div className="mt-6">
        <Suspense fallback={<UpcomingPickupsSkeleton />}>
          <UpcomingPickups />
        </Suspense>
      </div>
    </main>
  );
}
