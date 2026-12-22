// Reads for the times the store is open for pickups.
import { getPickupWindowsCollection, PickupWindowDocument } from '@/app/lib/db';
import { PickupDay, PickupWindow } from '@/app/lib/definitions';
import {
  addDays,
  dateToStoreParts,
  formatDay,
  formatTimeRange,
  orderablePickupDays,
  slotsForWindow,
  storeDateTimeToDate,
} from '@/app/lib/pickup';

function toPickupWindow(doc: PickupWindowDocument): PickupWindow {
  return {
    _id: doc._id.toString(),
    start: doc.start.toISOString(),
    end: doc.end.toISOString(),
  };
}

// The windows that overlap [from, to), earliest first.
export async function fetchPickupWindows(from: Date, to: Date): Promise<PickupWindow[]> {
  try {
    const collection = await getPickupWindowsCollection();
    const docs = await collection
      .find({ start: { $lt: to }, end: { $gt: from } })
      .sort({ start: 1 })
      .toArray();
    return docs.map(toPickupWindow);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch pickup times.');
  }
}

// The 30-minute slots in the windows on store days `fromYmd` through `toYmd`,
// grouped by day. Days without windows are left out.
export async function fetchPickupDays(fromYmd: string, toYmd: string): Promise<PickupDay[]> {
  const windows = await fetchPickupWindows(
    storeDateTimeToDate(fromYmd, 0),
    storeDateTimeToDate(addDays(toYmd, 1), 0),
  );
  const days: PickupDay[] = [];
  for (const window of windows) {
    const ymd = dateToStoreParts(new Date(window.start)).ymd;
    let day = days.find((d) => d.ymd === ymd);
    if (!day) {
      day = { ymd, label: formatDay(ymd), slots: [] };
      days.push(day);
    }
    for (const slot of slotsForWindow({ start: new Date(window.start), end: new Date(window.end) })) {
      day.slots.push({
        start: slot.start.toISOString(),
        end: slot.end.toISOString(),
        label: formatTimeRange(slot.start, slot.end),
      });
    }
  }
  return days;
}

// The slots a student can choose today: tomorrow through two weeks out.
// Checkout and "My orders" offer these, and the actions accept only these.
export async function fetchOrderablePickupDays(): Promise<PickupDay[]> {
  const { from, to } = orderablePickupDays();
  return fetchPickupDays(from, to);
}
