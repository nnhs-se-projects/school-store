// MongoDB document types and typed collection getters.
// These are the shapes actually stored in MongoDB (ObjectId, Date, Binary).
// The data functions in app/lib/data/ convert them to the UI types in
// definitions.ts, so raw documents never reach a component.
import { Binary, ClientSession, Db, ObjectId } from 'mongodb';
import client from '@/app/lib/mongodb';
import { EmailTemplateId, OrderStatus, StaffRole } from '@/app/lib/definitions';

export type ItemDocument = {
  _id: ObjectId;
  name: string;
  description: string;
  priceCents: number;
  sizes: { name: string; stock: number }[]; // unsized items have one entry named ONE_SIZE
  image?: { data: Binary; contentType: string; updatedAt: Date };
  createdAt: Date;
  updatedAt: Date;
};

export type OrderLineDocument = {
  itemId: ObjectId;
  name: string; // snapshot at order time
  size: string;
  quantity: number;
  unitPriceCents: number; // snapshot at order time
};

export type OrderDocument = {
  _id: ObjectId;
  orderNumber: number;
  userId: ObjectId | null; // null only for migrated orders whose user is gone
  name: string;
  email: string; // lowercased
  items: OrderLineDocument[];
  totalCents: number;
  note: string;
  status: OrderStatus;
  pickupStart: Date;
  pickupEnd: Date;
  reminderAt: Date;
  reminderSentAt: Date | null;
  createdAt: Date;
  completedAt: Date | null;
};

export type UserDocument = {
  _id: ObjectId;
  googleId: string;
  email: string; // lowercased
  name: string;
  cart: { itemId: ObjectId; size: string; quantity: number }[];
  createdAt: Date;
  lastSignInAt: Date;
};

export type PickupWindowDocument = {
  _id: ObjectId;
  start: Date;
  end: Date;
};

export type StaffDocument = {
  _id: string; // lowercased email
  role: StaffRole;
};

export type EmailTemplateDocument = {
  _id: EmailTemplateId;
  body: string;
  updatedAt: Date;
};

export type CounterDocument = {
  _id: 'orderNumber';
  seq: number;
};

// Connect (safe to call repeatedly) and return the database named in MONGODB_URI.
export async function getDb(): Promise<Db> {
  await client.connect();
  return client.db();
}

export async function getItemsCollection() {
  return (await getDb()).collection<ItemDocument>('items');
}

export async function getOrdersCollection() {
  return (await getDb()).collection<OrderDocument>('orders');
}

export async function getUsersCollection() {
  return (await getDb()).collection<UserDocument>('users');
}

export async function getPickupWindowsCollection() {
  return (await getDb()).collection<PickupWindowDocument>('pickupWindows');
}

export async function getStaffCollection() {
  return (await getDb()).collection<StaffDocument>('staff');
}

export async function getEmailTemplatesCollection() {
  return (await getDb()).collection<EmailTemplateDocument>('emailTemplates');
}

export async function getCountersCollection() {
  return (await getDb()).collection<CounterDocument>('counters');
}

// Run several writes as one transaction: either all of them happen or none
// do. Pass `{ session }` to every database call inside `work`.
export async function withTransaction<T>(
  work: (session: ClientSession) => Promise<T>,
): Promise<T> {
  await client.connect();
  const session = client.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}

// Turn an id from a URL or a form into an ObjectId. Returns null for anything
// that isn't a 24-character hex string, so pages can call notFound() instead
// of crashing on a bad id.
export function toObjectId(id: string): ObjectId | null {
  return /^[0-9a-f]{24}$/i.test(id) ? new ObjectId(id) : null;
}

const THIRTY_DAYS_IN_SECONDS = 30 * 24 * 60 * 60;

// Create every index the app relies on (see "Indexes" in
// docs/next-port/data-model.md). Safe to run again. /seed and the migration
// script call it; pass a database to index one other than MONGODB_URI's.
export async function ensureIndexes(db?: Db) {
  const target = db ?? (await getDb());
  await Promise.all([
    target.collection('users').createIndex({ email: 1 }, { unique: true }),
    target.collection('users').createIndex({ googleId: 1 }, { unique: true }),
    target.collection('orders').createIndex({ orderNumber: 1 }, { unique: true }),
    target.collection('orders').createIndex({ status: 1, pickupStart: 1 }),
    target.collection('orders').createIndex({ email: 1, pickupStart: -1 }),
    target.collection('orders').createIndex({ status: 1, reminderAt: 1, reminderSentAt: 1 }),
    target.collection('pickupWindows').createIndex({ start: 1 }),
    // Removes each window 30 days after it closes.
    target
      .collection('pickupWindows')
      .createIndex({ end: 1 }, { expireAfterSeconds: THIRTY_DAYS_IN_SECONDS }),
  ]);
}
