// This file contains type definitions for the data the UI works with.
// These are the serializable shapes that server components pass to client
// components: ids are strings, dates are ISO strings and money is integer
// cents. The shapes stored in MongoDB are in app/lib/db.ts.

// The size name used for items that come in one size. The UI hides the size
// picker when an item has only this size.
export const ONE_SIZE = 'N/A';

export type ItemSize = {
  name: string;
  stock: number; // units on hand; see "Inventory rules" in docs/next-port/data-model.md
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

// The numbers on the first-visit splash screen.
export type StoreStats = {
  totalOrders: number;
  totalItems: number;
};
