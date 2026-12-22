import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { requireRole } from '@/app/lib/session';
import { fetchPickupWindows } from '@/app/lib/data/pickup-windows';
import {
  addDays,
  calendarDays,
  dateToStoreParts,
  formatDay,
  minutesToTimeString,
  storeDateTimeToDate,
  storeToday,
} from '@/app/lib/pickup';
import PickupCalendar, { CALENDAR_MAX_OFFSET } from '@/app/ui/store/pickup-calendar';
import AddWindowForm from '@/app/ui/pickup-times/add-window-form';
import WindowRow from '@/app/ui/pickup-times/window-row';

export const metadata: Metadata = {
  title: 'Pickup times',
};

export default async function Page(props: { searchParams?: Promise<{ offset?: string }> }) {
  await requireRole('admin');
  const searchParams = await props.searchParams;
  const requested = Math.trunc(Number(searchParams?.offset) || 0);
  const offset = Math.max(-CALENDAR_MAX_OFFSET, Math.min(CALENDAR_MAX_OFFSET, requested));

  // The same two weeks the calendar shows, as editable rows grouped by day.
  const days = calendarDays(offset);
  const windows = await fetchPickupWindows(
    storeDateTimeToDate(days[0], 0),
    storeDateTimeToDate(addDays(days[13], 1), 0),
  );
  const byDay = days
    .map((ymd) => ({
      ymd,
      windows: windows
        .filter((w) => dateToStoreParts(new Date(w.start)).ymd === ymd)
        .map((w) => ({
          id: w._id,
          open: minutesToTimeString(dateToStoreParts(new Date(w.start)).minutes),
          close: minutesToTimeString(dateToStoreParts(new Date(w.end)).minutes),
        })),
    }))
    .filter((day) => day.windows.length > 0);

  return (
    <main className="flex flex-col gap-6">
      <h1 className={`${lusitana.className} text-2xl`}>Pickup Times</h1>
      <p className="text-sm text-gray-600">
        Students choose a 30-minute slot inside these times, from tomorrow through two weeks out.
      </p>
      <AddWindowForm defaultDate={addDays(storeToday(), 1)} />
      <PickupCalendar offset={offset} basePath="/dashboard/pickup-times" />
      <section className="flex flex-col gap-4">
        <h2 className="font-medium">Edit the times in these two weeks</h2>
        {byDay.length === 0 && <p className="text-sm text-gray-600">No pickup times in these two weeks.</p>}
        {byDay.map((day) => (
          <div key={day.ymd}>
            <h3 className="mb-2 text-sm font-semibold">{formatDay(day.ymd)}</h3>
            <div className="flex flex-col gap-2">
              {day.windows.map((w) => (
                <WindowRow key={w.id} id={w.id} open={w.open} close={w.close} />
              ))}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
