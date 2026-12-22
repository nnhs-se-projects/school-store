// This file contains type definitions for the data the UI works with.
// These are the serializable shapes that server components pass to client
// components: ids are strings, dates are ISO strings and money is integer
// cents. The shapes stored in MongoDB are in app/lib/db.ts.

// The size name used for items that come in one size. The UI hides the size
// picker when an item has only this size.
export const ONE_SIZE = 'N/A';

// The most of one item size a cart can hold, as on the legacy item page.
export const MAX_PER_CART_LINE = 10;

export type ItemSize = {
  name: string;
  stock: number; // units on hand; see "Inventory rules" in docs/next-port/data-model.md
  reserved: number; // units in pending orders
  available: number; // stock minus reserved (never below 0): what can still be ordered
};

export type Item = {
  _id: string;
  name: string;
  description: string;
  priceCents: number;
  sizes: ItemSize[];
  imageUrl: string | null; // served by /api/items/[id]/image
};

export type OrderStatus = 'pending' | 'completed';

export type OrderLine = {
  itemId: string;
  name: string;
  size: string;
  quantity: number;
  unitPriceCents: number;
};

export type Order = {
  _id: string;
  orderNumber: number;
  name: string;
  email: string;
  items: OrderLine[];
  totalCents: number;
  note: string;
  status: OrderStatus;
  pickupStart: string;
  pickupEnd: string;
  createdAt: string;
  completedAt: string | null;
  late: boolean; // still pending, and its pickup time has passed
};

// One line of the signed-in user's cart, with the item's current details.
export type CartLine = {
  itemId: string;
  size: string;
  quantity: number;
  name: string; // the item's current name ('' if it was deleted)
  priceCents: number; // the item's current price
  imageUrl: string | null;
  available: number; // for this size; the cart itself doesn't reserve anything
  // 'removed': the item or size no longer exists. 'reduced': fewer are
  // available than are in the cart. Checkout is blocked while any line has one.
  problem: 'removed' | 'reduced' | null;
};

// A 30-minute pickup slot, and the slots offered on one day.
export type PickupSlot = {
  start: string; // ISO string; this is the value forms send
  end: string;
  label: string; // "9:00 AM – 9:30 AM"
};

export type PickupDay = {
  ymd: string; // "2027-01-12"
  label: string; // "Tue, Jan 12"
  slots: PickupSlot[];
};

export type PickupWindow = {
  _id: string;
  start: string;
  end: string;
};

export type StaffRole = 'volunteer' | 'admin';

export type StaffMember = {
  email: string;
  role: StaffRole;
};

export const EMAIL_TEMPLATE_IDS = [
  'orderConfirmationStudent',
  'orderConfirmationStore',
  'orderCancellation',
  'pickupReminder',
] as const;

export type EmailTemplateId = (typeof EMAIL_TEMPLATE_IDS)[number];

export type EmailTemplate = {
  _id: EmailTemplateId;
  body: string; // may contain <student name>, <full order> and <order items>
  updatedAt: string;
};

// The numbers on the dashboard's cards.
export type DashboardCounts = {
  pendingOrders: number;
  pickupsToday: number; // pending orders with a pickup today
  totalOrders: number;
  itemsSold: number; // units in completed (picked-up) orders
};

// The numbers on the first-visit splash screen.
export type StoreStats = {
  totalOrders: number;
  totalItems: number;
};
