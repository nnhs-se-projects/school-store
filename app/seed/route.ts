// Route Handler that loads placeholder data for development.
// Visit /seed to replace the store's data with the placeholders in
// app/lib/placeholder-data.ts. Staff are kept, so you stay an admin.
// It refuses to run in production.
import { Binary, ObjectId } from 'mongodb';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  ensureIndexes,
  getCountersCollection,
  getEmailTemplatesCollection,
  getItemsCollection,
  getOrdersCollection,
  getPickupWindowsCollection,
  getUsersCollection,
  ItemDocument,
  OrderDocument,
} from '@/app/lib/db';
import {
  addDays,
  storeDateTimeToDate,
  storeToday,
  timeStringToMinutes,
} from '@/app/lib/pickup';
import {
  emailTemplates,
  items,
  orders,
  pickupWindows,
  users,
} from '@/app/lib/placeholder-data';

const DAY_MS = 24 * 60 * 60 * 1000;

// Turn { daysFromToday, start: 'HH:MM', end: 'HH:MM' } into real Dates.
function toTimeRange(pickup: { daysFromToday: number; start: string; end: string }) {
  const ymd = addDays(storeToday(), pickup.daysFromToday);
  const startMinutes = timeStringToMinutes(pickup.start);
  const endMinutes = timeStringToMinutes(pickup.end);
  if (startMinutes === null || endMinutes === null) {
    throw new Error(`Bad placeholder time: ${pickup.start}-${pickup.end}`);
  }
  return {
    start: storeDateTimeToDate(ymd, startMinutes),
    end: storeDateTimeToDate(ymd, endMinutes),
  };
}

async function readImage(fileName: string) {
  const data = await readFile(path.join(process.cwd(), 'public', 'img', fileName));
  const contentType = fileName.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
  return { data: new Binary(data), contentType, updatedAt: new Date() };
}

export async function GET() {
  if (process.env.NODE_ENV === 'production') {
    return Response.json(
      { error: 'The seed route is turned off in production.' },
      { status: 403 },
    );
  }

  try {
    const now = new Date();

    // Convert the plain placeholder objects into MongoDB documents: id
    // strings become ObjectIds and pickup days become Dates.
    const itemDocuments: ItemDocument[] = await Promise.all(
      items.map(async (item) => ({
        _id: new ObjectId(item._id),
        name: item.name,
        description: item.description,
        priceCents: item.priceCents,
        sizes: item.sizes,
        ...(item.image ? { image: await readImage(item.image) } : {}),
        createdAt: now,
        updatedAt: now,
      })),
    );

    const userDocuments = users.map((user) => ({
      _id: new ObjectId(user._id),
      googleId: user.googleId,
      email: user.email,
      name: user.name,
      cart: user.cart.map((line) => ({ ...line, itemId: new ObjectId(line.itemId) })),
      createdAt: now,
      lastSignInAt: now,
    }));

    const windowDocuments = pickupWindows.map((window) => ({
      _id: new ObjectId(),
      ...toTimeRange(window),
    }));

    const orderDocuments: OrderDocument[] = orders.map((order) => {
      const user = users.find((u) => u._id === order.userId)!;
      const lines = order.items.map((line) => {
        const item = items.find((i) => i._id === line.itemId)!;
        return {
          itemId: new ObjectId(line.itemId),
          name: item.name,
          size: line.size,
          quantity: line.quantity,
          unitPriceCents: item.priceCents,
        };
      });
      const { start, end } = toTimeRange(order.pickup);
      const reminderAt = new Date(start.getTime() - DAY_MS);
      const completed = order.status === 'completed';
      return {
        _id: new ObjectId(order._id),
        orderNumber: order.orderNumber,
        userId: new ObjectId(user._id),
        name: user.name,
        email: user.email,
        items: lines,
        totalCents: lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0),
        note: order.note,
        status: order.status,
        pickupStart: start,
        pickupEnd: end,
        reminderAt,
        reminderSentAt: completed ? reminderAt : null,
        createdAt: new Date(Math.min(now.getTime(), start.getTime() - 2 * DAY_MS)),
        completedAt: completed ? end : null,
      };
    });

    const templateDocuments = emailTemplates.map((template) => ({
      ...template,
      updatedAt: now,
    }));

    // Start from a clean slate so the route is safe to run repeatedly.
    // Staff are left alone.
    const [itemsCollection, usersCollection, windowsCollection, ordersCollection, templatesCollection, countersCollection] =
      await Promise.all([
        getItemsCollection(),
        getUsersCollection(),
        getPickupWindowsCollection(),
        getOrdersCollection(),
        getEmailTemplatesCollection(),
        getCountersCollection(),
      ]);
    await Promise.all([
      itemsCollection.deleteMany({}),
      usersCollection.deleteMany({}),
      windowsCollection.deleteMany({}),
      ordersCollection.deleteMany({}),
      templatesCollection.deleteMany({}),
      countersCollection.deleteMany({}),
    ]);

    const [itemsResult, usersResult, windowsResult, ordersResult, templatesResult] =
      await Promise.all([
        itemsCollection.insertMany(itemDocuments),
        usersCollection.insertMany(userDocuments),
        windowsCollection.insertMany(windowDocuments),
        ordersCollection.insertMany(orderDocuments),
        templatesCollection.insertMany(templateDocuments),
      ]);
    const lastOrderNumber = Math.max(...orders.map((order) => order.orderNumber));
    await countersCollection.insertOne({ _id: 'orderNumber', seq: lastOrderNumber });

    await ensureIndexes();

    return Response.json({
      message: 'Database seeded successfully',
      counts: {
        items: itemsResult.insertedCount,
        users: usersResult.insertedCount,
        pickupWindows: windowsResult.insertedCount,
        orders: ordersResult.insertedCount,
        emailTemplates: templatesResult.insertedCount,
      },
      nextOrderNumber: lastOrderNumber + 1,
    });
  } catch (error) {
    console.error('Seed Error:', error);
    return Response.json({ error: String(error) }, { status: 500 });
  }
}
