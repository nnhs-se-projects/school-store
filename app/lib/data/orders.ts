// Reads for orders.
import { ObjectId } from 'mongodb';
import { getOrdersCollection } from '@/app/lib/db';

// The key for one item size in a ReservedQuantities lookup.
export function reservationKey(itemId: string, size: string) {
  return `${itemId}|${size}`;
}

// Units reserved by pending orders, keyed by reservationKey(itemId, size).
// Available = stock - reserved (see "Inventory rules" in docs/next-port/data-model.md).
export type ReservedQuantities = Record<string, number>;

export async function fetchReservedQuantities(): Promise<ReservedQuantities> {
  try {
    const collection = await getOrdersCollection();
    const rows = await collection
      .aggregate<{ _id: { itemId: ObjectId; size: string }; quantity: number }>([
        { $match: { status: 'pending' } },
        { $unwind: '$items' },
        {
          $group: {
            _id: { itemId: '$items.itemId', size: '$items.size' },
            quantity: { $sum: '$items.quantity' },
          },
        },
      ])
      .toArray();

    const reserved: ReservedQuantities = {};
    for (const row of rows) {
      reserved[reservationKey(row._id.itemId.toString(), row._id.size)] = row.quantity;
    }
    return reserved;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch reserved quantities.');
  }
}
