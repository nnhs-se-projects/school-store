// Store-wide numbers for the splash screen and the dashboard's cards.
import { getOrdersCollection } from '@/app/lib/db';
import { DashboardCounts, StoreStats } from '@/app/lib/definitions';
import { addDays, storeDateTimeToDate, storeToday } from '@/app/lib/pickup';

// The total quantity in the orders matching `filter`, counted by the database
// so no orders are loaded into memory.
async function sumQuantities(filter: object): Promise<number> {
  const collection = await getOrdersCollection();
  const rows = await collection
    .aggregate<{ total: number }>([
      { $match: filter },
      { $unwind: '$items' },
      { $group: { _id: null, total: { $sum: '$items.quantity' } } },
    ])
    .toArray();
  return rows[0]?.total ?? 0;
}

// For the first-visit splash screen: every order, and every unit ordered.
export async function fetchStoreStats(): Promise<StoreStats> {
  try {
    const collection = await getOrdersCollection();
    const [totalOrders, totalItems] = await Promise.all([
      collection.countDocuments(),
      sumQuantities({}),
    ]);
    return { totalOrders, totalItems };
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch store stats.');
  }
}

// For the dashboard's cards. The four counts run in parallel.
export async function fetchDashboardCounts(): Promise<DashboardCounts> {
  try {
    const collection = await getOrdersCollection();
    const today = storeToday();
    const [pendingOrders, pickupsToday, totalOrders, itemsSold] = await Promise.all([
      collection.countDocuments({ status: 'pending' }),
      collection.countDocuments({
        status: 'pending',
        pickupStart: { $gte: storeDateTimeToDate(today, 0), $lt: storeDateTimeToDate(addDays(today, 1), 0) },
      }),
      collection.countDocuments(),
      sumQuantities({ status: 'completed' }),
    ]);
    return { pendingOrders, pickupsToday, totalOrders, itemsSold };
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the dashboard counts.');
  }
}
