import Link from 'next/link';
import clsx from 'clsx';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { fetchPickupWindows } from '@/app/lib/data/pickup-windows';
import {
  addDays,
  calendarDays,
  dateToStoreParts,
  formatDay,
  formatTimeRange,
  storeDateTimeToDate,
  storeToday,
} from '@/app/lib/pickup';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// How many two-week steps the arrows can move back or forward.
export const CALENDAR_MAX_OFFSET = 1;

// Two weeks of pickup times, starting on this week's Sunday. `offset` moves the
// calendar by two weeks at a time (from the page's ?offset=), as in the legacy app.
// The storefront, the contact page and the admin's pickup-times page use it.
export default async function PickupCalendar({
  offset,
  basePath,
}: {
  offset: number;
  basePath: string;
}) {
  const today = storeToday();
  const days = calendarDays(offset);
  const firstDay = days[0];

  const windows = await fetchPickupWindows(
    storeDateTimeToDate(firstDay, 0),
    storeDateTimeToDate(addDays(firstDay, 14), 0),
  );
  const timesByDay = new Map<string, string[]>();
  for (const window of windows) {
    const ymd = dateToStoreParts(new Date(window.start)).ymd;
    timesByDay.set(ymd, [...(timesByDay.get(ymd) ?? []), formatTimeRange(window.start, window.end)]);
  }

  const hrefFor = (newOffset: number) => (newOffset === 0 ? basePath : `${basePath}?offset=${newOffset}`);
  const arrowClass = 'rounded-md border border-gray-300 p-1 hover:bg-gray-100';

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-4">
        <p className="text-sm text-gray-600">
          {formatDay(firstDay)} – {formatDay(days[13])}
        </p>
        <nav aria-label="Pickup calendar" className="flex gap-2">
          {offset > -CALENDAR_MAX_OFFSET ? (
            <Link href={hrefFor(offset - 1)} scroll={false} className={arrowClass}>
              <span className="sr-only">Previous two weeks</span>
              <ChevronLeftIcon className="w-5" />
            </Link>
          ) : (
            <span className={clsx(arrowClass, 'opacity-30')} aria-hidden="true">
              <ChevronLeftIcon className="w-5" />
            </span>
          )}
          {offset < CALENDAR_MAX_OFFSET ? (
            <Link href={hrefFor(offset + 1)} scroll={false} className={arrowClass}>
              <span className="sr-only">Next two weeks</span>
              <ChevronRightIcon className="w-5" />
            </Link>
          ) : (
            <span className={clsx(arrowClass, 'opacity-30')} aria-hidden="true">
              <ChevronRightIcon className="w-5" />
            </span>
          )}
        </nav>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] table-fixed border-collapse text-xs md:text-sm">
          <thead>
            <tr>
              {WEEKDAYS.map((day) => (
                <th key={day} scope="col" className="bg-huskie-navy py-2 font-semibold text-white">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[0, 1].map((week) => (
              <tr key={week}>
                {days.slice(week * 7, week * 7 + 7).map((ymd) => {
                  const times = timesByDay.get(ymd);
                  return (
                    <td
                      key={ymd}
                      className={clsx(
                        'h-24 border border-gray-200 p-2 align-top',
                        ymd === today ? 'bg-orange-50 outline-2 -outline-offset-2 outline-huskie-orange' : 'bg-white',
                      )}
                    >
                      <div className="mb-1 font-semibold">{Number(ymd.slice(8))}</div>
                      {times ? (
                        <ul className="space-y-1 text-huskie-navy">
                          {times.map((time) => (
                            <li key={time}>{time}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-gray-400">Closed</p>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
