'use server';

import { z } from 'zod';
import { ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import {
  getCountersCollection,
  getItemsCollection,
  getOrdersCollection,
  getUsersCollection,
  OrderDocument,
  toObjectId,
  withTransaction,
} from '@/app/lib/db';
import { fetchCart } from '@/app/lib/data/cart';
import { fetchOrderablePickupDays } from '@/app/lib/data/pickup-windows';
import { sendOrderCancellation, sendOrderConfirmation, sendPickupReminder } from '@/app/lib/email';
import { formatPickup } from '@/app/lib/pickup';
import { requireRole } from '@/app/lib/session';

const DAY_MS = 24 * 60 * 60 * 1000;

// The slot a form sent, if it is one a student can choose right now.
async function findOrderableSlot(start: string) {
  const days = await fetchOrderablePickupDays();
  return days.flatMap((day) => day.slots).find((slot) => slot.start === start);
}

const SLOT_GONE = 'That pickup time is no longer available. Please choose another.';

export type PlaceOrderState = {
  errors?: {
    slot?: string[];
    note?: string[];
    payInCash?: string[];
  };
  message?: string | null;
};

const PlaceOrder = z.object({
  slot: z.string({ invalid_type_error: 'Choose a pickup time.' }).min(1, 'Choose a pickup time.'),
  note: z.string().max(500, 'Keep the note under 500 characters.'),
  payInCash: z.literal('on', {
    errorMap: () => ({ message: 'Please confirm that you will pay in cash at pickup.' }),
  }),
});

export async function placeOrder(
  prevState: PlaceOrderState,
  formData: FormData,
): Promise<PlaceOrderState> {
  // 1. Authorize
  const user = await requireRole('student');

  // 2. Validate
  const validatedFields = PlaceOrder.safeParse({
    slot: formData.get('slot'),
    note: formData.get('note') ?? '',
    payInCash: formData.get('payInCash'),
  });
  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Please fix the highlighted fields.',
    };
  }
  const { slot: slotStart, note } = validatedFields.data;

  // 3. Write
  let order: OrderDocument;
  try {
    // Re-check everything on the server: the cart, the stock and the slot can
    // all have changed since the page loaded.
    const [cart, slot] = await Promise.all([fetchCart(user.email), findOrderableSlot(slotStart)]);
    if (cart.length === 0) {
      return { message: 'Your cart is empty.' };
    }
    if (cart.some((line) => line.problem)) {
      return { message: 'Some items in your cart have changed. Go back to your cart to fix them.' };
    }
    if (!slot) {
      return { errors: { slot: [SLOT_GONE] }, message: 'Please fix the highlighted fields.' };
    }

    const users = await getUsersCollection();
    const userDoc = await users.findOne({ email: user.email }, { projection: { _id: 1 } });
    // Copy each item's current name and price into the order, so later
    // changes to the item don't change what the student ordered.
    const items = cart.map((line) => ({
      itemId: new ObjectId(line.itemId),
      name: line.name,
      size: line.size,
      quantity: line.quantity,
      unitPriceCents: line.priceCents,
    }));
    const pickupStart = new Date(slot.start);

    // Number the order, save it and empty the cart together: either all three
    // happen or none do.
    order = await withTransaction(async (session) => {
      const counters = await getCountersCollection();
      const counter = await counters.findOneAndUpdate(
        { _id: 'orderNumber' },
        { $inc: { seq: 1 } },
        { upsert: true, returnDocument: 'after', session },
      );
      const doc: OrderDocument = {
        _id: new ObjectId(),
        orderNumber: counter!.seq,
        userId: userDoc?._id ?? null,
        name: user.name,
        email: user.email,
        items,
        totalCents: items.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0),
        note: note.trim(),
        status: 'pending',
        pickupStart,
        pickupEnd: new Date(slot.end),
        reminderAt: new Date(pickupStart.getTime() - DAY_MS),
        reminderSentAt: null,
        createdAt: new Date(),
        completedAt: null,
      };
      const orders = await getOrdersCollection();
      await orders.insertOne(doc, { session });
      await users.updateOne({ email: user.email }, { $set: { cart: [] } }, { session });
      return doc;
    });
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to place your order.' };
  }

  // Email after the response is sent, so placing an order doesn't wait on Gmail.
  after(() => sendOrderConfirmation(order));

  // 4. Refresh (availability on the home and item pages changes too)
  revalidatePath('/', 'layout');

  // 5. Navigate
  redirect(`/cart/confirmation?order=${order.orderNumber}`);
}

export async function cancelMyOrder(orderId: string) {
  const user = await requireRole('student');

  const _id = toObjectId(orderId);
  if (!_id) {
    console.error(`Invalid order id: ${orderId}`);
    return;
  }

  try {
    // Students can cancel only their own orders that haven't been picked up.
    const orders = await getOrdersCollection();
    await orders.deleteOne({ _id, email: user.email, status: 'pending' });
  } catch (error) {
    console.error('Database Error:', error);
    return;
  }

  revalidatePath('/', 'layout');
}

export type ChangePickupState = {
  errors?: {
    slot?: string[];
  };
  message?: string | null;
  changed?: boolean;
};

const ChangePickup = z.object({
  slot: z.string({ invalid_type_error: 'Choose a pickup time.' }).min(1, 'Choose a pickup time.'),
});

export async function changeMyPickupTime(
  orderId: string,
  prevState: ChangePickupState,
  formData: FormData,
): Promise<ChangePickupState> {
  const user = await requireRole('student');

  const validatedFields = ChangePickup.safeParse({ slot: formData.get('slot') });
  if (!validatedFields.success) {
    return { errors: validatedFields.error.flatten().fieldErrors, message: 'Choose a new pickup time.' };
  }
  const _id = toObjectId(orderId);
  if (!_id) {
    return { message: 'That order no longer exists.' };
  }

  let moved: OrderDocument;
  let reminderWasSent: boolean;
  try {
    const slot = await findOrderableSlot(validatedFields.data.slot);
    if (!slot) {
      return { errors: { slot: [SLOT_GONE] }, message: 'Choose a new pickup time.' };
    }
    const pickupStart = new Date(slot.start);
    const changes = {
      pickupStart,
      pickupEnd: new Date(slot.end),
      reminderAt: new Date(pickupStart.getTime() - DAY_MS),
      reminderSentAt: null,
    };
    // Only the student's own orders that haven't been picked up can move.
    const orders = await getOrdersCollection();
    const before = await orders.findOneAndUpdate(
      { _id, email: user.email, status: 'pending' },
      { $set: changes },
      { returnDocument: 'before' },
    );
    if (!before) {
      return { message: 'That order can no longer be changed.' };
    }
    reminderWasSent = before.reminderSentAt !== null;
    moved = { ...before, ...changes };
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to change the pickup time.' };
  }

  // As in the legacy app: if the reminder for the old time already went out,
  // send one for the new time right away.
  if (reminderWasSent) {
    after(async () => {
      if (await sendPickupReminder(moved)) {
        const orders = await getOrdersCollection();
        await orders.updateOne({ _id, reminderSentAt: null }, { $set: { reminderSentAt: new Date() } });
      }
    });
  }

  revalidatePath('/orders');
  return {
    changed: true,
    message: `Your pickup is now ${formatPickup(moved.pickupStart, moved.pickupEnd)}.`,
  };
}

// ---------------------------------------------------------------------------
// Volunteers

// The student picked up their order: mark it completed and take its items out
// of stock. See "Inventory rules" in docs/next-port/data-model.md.
export async function checkOffOrder(orderId: string) {
  await requireRole('volunteer');

  const _id = toObjectId(orderId);
  if (!_id) {
    console.error(`Invalid order id: ${orderId}`);
    return;
  }

  try {
    // Both changes happen in one transaction. The status only changes if the
    // order is still pending, so checking it off twice (a double click, or two
    // volunteers at once) can't take the items out of stock twice.
    await withTransaction(async (session) => {
      const orders = await getOrdersCollection();
      const order = await orders.findOneAndUpdate(
        { _id, status: 'pending' },
        { $set: { status: 'completed', completedAt: new Date() } },
        { session },
      );
      if (!order) return; // already checked off, or deleted

      const items = await getItemsCollection();
      for (const line of order.items) {
        // Take the units out of stock, but never below 0.
        const taken = await items.updateOne(
          { _id: line.itemId, sizes: { $elemMatch: { name: line.size, stock: { $gte: line.quantity } } } },
          { $inc: { 'sizes.$.stock': -line.quantity } },
          { session },
        );
        if (taken.matchedCount === 0) {
          await items.updateOne(
            { _id: line.itemId, 'sizes.name': line.size },
            { $set: { 'sizes.$.stock': 0 } },
            { session },
          );
        }
      }
    });
  } catch (error) {
    console.error('Database Error:', error);
    return;
  }

  // Stock shows on the storefront too, so refresh every page.
  revalidatePath('/', 'layout');
}

// Delete an order. If it was still pending, the student gets the cancellation email.
export async function deleteOrder(orderId: string) {
  await requireRole('volunteer');

  const _id = toObjectId(orderId);
  if (!_id) {
    console.error(`Invalid order id: ${orderId}`);
    return;
  }

  let deleted: OrderDocument | null;
  try {
    const orders = await getOrdersCollection();
    deleted = await orders.findOneAndDelete({ _id });
  } catch (error) {
    console.error('Database Error:', error);
    return;
  }

  if (deleted?.status === 'pending') {
    const order = deleted;
    after(() => sendOrderCancellation(order));
  }

  revalidatePath('/', 'layout');
}
