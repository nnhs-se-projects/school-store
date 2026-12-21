// Store-wide numbers for the first-visit splash screen.
import { getOrdersCollection } from '@/app/lib/db';
import { StoreStats } from '@/app/lib/definitions';

export async function fetchStoreStats(): Promise<StoreStats> {
  try {
    const collection = await getOrdersCollection();
    // The database does the counting, so no orders are loaded into memory.
    const [totalOrders, itemTotals] = await Promise.all([
      collection.countDocuments(),
      collection
        .aggregate<{ totalItems: number }>([
          { $unwind: '$items' },
          { $group: { _id: null, totalItems: { $sum: '$items.quantity' } } },
        ])
        .toArray(),
    ]);
    return { totalOrders, totalItems: itemTotals[0]?.totalItems ?? 0 };
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch store stats.');
  }
}
