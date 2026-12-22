// Reads for orders.
import { ObjectId } from 'mongodb';
import { getOrdersCollection, OrderDocument } from '@/app/lib/db';
import { Order } from '@/app/lib/definitions';

// The key for one item size in a ReservedQuantities lookup.
export function reservationKey(itemId: string, size: string) {
  return `${itemId}|${size}`;
}

// Units reserved by pending orders, keyed by reservationKey(itemId, size).
// Available = stock - reserved (see "Inventory rules" in docs/next-port/data-model.md).
export type ReservedQuantities = Record<string, number>;

// Pass item ids to count only those items.
export async function fetchReservedQuantities(itemIds?: ObjectId[]): Promise<ReservedQuantities> {
  try {
    const collection = await getOrdersCollection();
    const rows = await collection
      .aggregate<{ _id: { itemId: ObjectId; size: string }; quantity: number }>([
        { $match: { status: 'pending', ...(itemIds ? { 'items.itemId': { $in: itemIds } } : {}) } },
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

// Convert a stored document into the serializable `Order` shape the UI expects.
export function toOrder(doc: OrderDocument): Order {
  return {
    _id: doc._id.toString(),
    orderNumber: doc.orderNumber,
    name: doc.name,
    email: doc.email,
    items: doc.items.map((line) => ({
      itemId: line.itemId.toString(),
      name: line.name,
      size: line.size,
      quantity: line.quantity,
      unitPriceCents: line.unitPriceCents,
    })),
    totalCents: doc.totalCents,
    note: doc.note,
    status: doc.status,
    pickupStart: doc.pickupStart.toISOString(),
    pickupEnd: doc.pickupEnd.toISOString(),
    createdAt: doc.createdAt.toISOString(),
    completedAt: doc.completedAt ? doc.completedAt.toISOString() : null,
  };
}

// A user's orders for "My orders": pending ones soonest first, completed ones
// most recent first.
export async function fetchMyOrders(email: string): Promise<{ current: Order[]; previous: Order[] }> {
  try {
    const collection = await getOrdersCollection();
    const docs = await collection.find({ email }).sort({ pickupStart: -1 }).toArray();
    const orders = docs.map(toOrder);
    return {
      current: orders.filter((order) => order.status === 'pending').reverse(),
      previous: orders.filter((order) => order.status === 'completed'),
    };
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch your orders.');
  }
}

// One of the user's orders by its number, or null if it isn't theirs.
export async function fetchMyOrderByNumber(email: string, orderNumber: number): Promise<Order | null> {
  try {
    const collection = await getOrdersCollection();
    const doc = await collection.findOne({ email, orderNumber });
    return doc ? toOrder(doc) : null;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the order.');
  }
}
