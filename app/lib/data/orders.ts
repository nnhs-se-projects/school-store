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
    late: doc.status === 'pending' && doc.pickupEnd.getTime() < Date.now(),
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

// How many orders make up "a page" when paginating.
export const ITEMS_PER_PAGE = 6;

// Escape characters that mean something in a regular expression, so a search
// for "(" or "." matches those characters literally.
function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Orders with this status whose name or email contains `query`, or whose
// order number is `query`. An empty query matches every order.
function buildFilter(status: OrderDocument['status'], query: string) {
  const trimmed = query.trim();
  if (!trimmed) return { status };
  const regex = { $regex: escapeRegex(trimmed), $options: 'i' };
  const or: object[] = [{ name: regex }, { email: regex }];
  if (/^\d+$/.test(trimmed)) or.push({ orderNumber: Number(trimmed) });
  return { status, $or: or };
}

// Pending orders soonest pickup first (late ones at the top); completed
// orders most recent pickup first.
function sortFor(status: OrderDocument['status']) {
  return { pickupStart: status === 'pending' ? 1 : -1, orderNumber: 1 } as const;
}

// One page of orders for the dashboard's order lists.
export async function fetchFilteredOrders(
  status: OrderDocument['status'],
  query: string,
  currentPage: number,
): Promise<Order[]> {
  try {
    const collection = await getOrdersCollection();
    const docs = await collection
      .find(buildFilter(status, query))
      .sort(sortFor(status))
      .skip((currentPage - 1) * ITEMS_PER_PAGE)
      .limit(ITEMS_PER_PAGE)
      .toArray();
    return docs.map(toOrder);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch orders.');
  }
}

// How many orders match, for the page count: Math.ceil(count / ITEMS_PER_PAGE).
export async function fetchOrdersCount(status: OrderDocument['status'], query = ''): Promise<number> {
  try {
    const collection = await getOrdersCollection();
    return await collection.countDocuments(buildFilter(status, query));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to count orders.');
  }
}

// The next pending orders to be picked up, for the dashboard overview.
// Late orders (pickup time passed, not checked off) come first.
export async function fetchUpcomingPickups(limit = 6): Promise<Order[]> {
  try {
    const collection = await getOrdersCollection();
    const docs = await collection.find({ status: 'pending' }).sort(sortFor('pending')).limit(limit).toArray();
    return docs.map(toOrder);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch upcoming pickups.');
  }
}

// Every order with this status, for the XLSX export.
export async function fetchOrdersForExport(status: OrderDocument['status']): Promise<Order[]> {
  try {
    const collection = await getOrdersCollection();
    const docs = await collection.find({ status }).sort(sortFor(status)).toArray();
    return docs.map(toOrder);
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch orders.');
  }
}
