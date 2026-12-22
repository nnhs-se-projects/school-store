import Image from 'next/image';
import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { lusitana } from '@/app/ui/fonts';
import ItemGrid from '@/app/ui/store/item-grid';
import PickupCalendar, { CALENDAR_MAX_OFFSET } from '@/app/ui/store/pickup-calendar';
import Splash, { SPLASH_COOKIE } from '@/app/ui/store/splash';
import { ItemGridSkeleton } from '@/app/ui/skeletons';
import { storeButtonClass } from '@/app/ui/store/buttons';

export default async function Page(props: {
  searchParams?: Promise<{ offset?: string }>;
}) {
  const searchParams = await props.searchParams;
  const requested = Math.trunc(Number(searchParams?.offset) || 0);
  const offset = Math.max(-CALENDAR_MAX_OFFSET, Math.min(CALENDAR_MAX_OFFSET, requested));
  const showSplash = !(await cookies()).has(SPLASH_COOKIE);

  return (
    <main className="flex flex-col gap-10">
      {showSplash && (
        <Suspense fallback={null}>
          <Splash />
        </Suspense>
      )}

      <section className="relative overflow-hidden rounded-xl">
        <Image
          src="/img/Store-Front-1440.jpg"
          width={2238}
          height={1440}
          alt="The Naperville North school store"
          loading="eager"
          fetchPriority="high"
          sizes="(min-width: 1152px) 1120px, 100vw"
          className="h-64 w-full object-cover object-top md:h-96"
        />
        <div className="absolute inset-0 flex flex-col items-start justify-end gap-4 bg-linear-to-t from-huskie-navy/90 to-transparent p-6 md:p-10">
          <h1 className={`${lusitana.className} text-3xl text-white md:text-5xl`}>
            Naperville North Huskie Store
          </h1>
          <a href="#items" className={storeButtonClass}>
            Shop now
          </a>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className={`${lusitana.className} text-2xl text-huskie-navy`}>Pickup times</h2>
        <p>
          The Huskie Store is open on school days Monday through Friday during 4th, 5th, and 6th
          period. Order online, then pick up and pay at one of these times.
        </p>
        <PickupCalendar offset={offset} basePath="/" />
      </section>

      <section id="items" className="flex scroll-mt-4 flex-col gap-4">
        <h2 className={`${lusitana.className} text-2xl text-huskie-navy`}>Shop</h2>
        <Suspense fallback={<ItemGridSkeleton />}>
          <ItemGrid />
        </Suspense>
      </section>
    </main>
  );
}
