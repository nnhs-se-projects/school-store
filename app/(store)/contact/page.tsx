import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import PickupCalendar, { CALENDAR_MAX_OFFSET } from '@/app/ui/store/pickup-calendar';

export const metadata: Metadata = {
  title: 'Contact',
};

export default async function Page(props: { searchParams?: Promise<{ offset?: string }> }) {
  const searchParams = await props.searchParams;
  const requested = Math.trunc(Number(searchParams?.offset) || 0);
  const offset = Math.max(-CALENDAR_MAX_OFFSET, Math.min(CALENDAR_MAX_OFFSET, requested));

  return (
    <main className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h1 className={`${lusitana.className} text-2xl text-huskie-navy md:text-3xl`}>Contact</h1>
        <p>
          <strong>Address:</strong> Naperville North High School, 899 N Mill St, Naperville, IL 60563
        </p>
        <p>
          <strong>Email:</strong>{' '}
          <a href="mailto:napervillenorthschoolstore@gmail.com" className="text-huskie-navy underline">
            napervillenorthschoolstore@gmail.com
          </a>
        </p>
        <p>
          The Huskie Store is open on school days Monday through Friday during 4th, 5th, and 6th
          period.
        </p>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className={`${lusitana.className} text-xl text-huskie-navy`}>Pickup times</h2>
        <PickupCalendar offset={offset} basePath="/contact" />
      </section>
    </main>
  );
}
