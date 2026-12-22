// Reads for the times the store is open for pickups.
import { getPickupWindowsCollection, PickupWindowDocument } from '@/app/lib/db';
import { PickupWindow } from '@/app/lib/definitions';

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
