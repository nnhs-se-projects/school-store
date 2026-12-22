'use server';

import { z } from 'zod';
import { ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import {
  getOrdersCollection,
  getPickupWindowsCollection,
  OrderDocument,
  PickupWindowDocument,
  toObjectId,
  withTransaction,
} from '@/app/lib/db';
import { sendOrderCancellation } from '@/app/lib/email';
import {
  addDays,
  dateToStoreParts,
  formatPickup,
  storeDateTimeToDate,
  timeStringToMinutes,
  TimeRange,
} from '@/app/lib/pickup';
import { requireRole } from '@/app/lib/session';

// A pending order that a change would leave without a pickup window.
export type WindowConflict = {
  orderId: string;
  orderNumber: number;
  name: string;
  email: string;
  pickup: string;
};

export type WindowState = {
  errors?: {
    date?: string[];
    open?: string[];
    close?: string[];
  };
  message?: string | null;
  conflicts?: WindowConflict[];
  done?: boolean;
};

const Times = z
  .object({
    open: z.string().refine((t) => timeStringToMinutes(t) !== null, 'Enter an opening time.'),
    close: z.string().refine((t) => timeStringToMinutes(t) !== null, 'Enter a closing time.'),
  })
  .refine(({ open, close }) => (timeStringToMinutes(close) ?? 0) > (timeStringToMinutes(open) ?? 0), {
    message: 'The store has to close after it opens.',
    path: ['close'],
  });

const NewWindow = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date.'),
});

// The other windows on the same store day as `day`.
async function windowsOnDay(day: Date, except?: ObjectId): Promise<PickupWindowDocument[]> {
  const ymd = dateToStoreParts(day).ymd;
  const windows = await getPickupWindowsCollection();
  return windows
    .find({
      start: { $gte: storeDateTimeToDate(ymd, 0), $lt: storeDateTimeToDate(addDays(ymd, 1), 0) },
      ...(except ? { _id: { $ne: except } } : {}),
    })
    .toArray();
}

function overlaps(a: TimeRange, b: TimeRange) {
  return a.start < b.end && b.start < a.end;
}

// Pending orders in `window` that won't fit inside any window that remains
// once the change is made (`replacement`, or nothing for a delete).
async function findConflicts(window: PickupWindowDocument, replacement: TimeRange | null): Promise<OrderDocument[]> {
  const remaining: TimeRange[] = [...(await windowsOnDay(window.start, window._id)), ...(replacement ? [replacement] : [])];
  const orders = await getOrdersCollection();
  const affected = await orders
    .find({ status: 'pending', pickupStart: { $gte: window.start, $lt: window.end } })
    .sort({ pickupStart: 1 })
    .toArray();
  return affected.filter(
    (order) => !remaining.some((w) => w.start <= order.pickupStart && order.pickupEnd <= w.end),
  );
}

function toConflict(order: OrderDocument): WindowConflict {
  return {
    orderId: order._id.toString(),
    orderNumber: order.orderNumber,
    name: order.name,
    email: order.email,
    pickup: formatPickup(order.pickupStart, order.pickupEnd),
  };
}

export async function createPickupWindow(prevState: WindowState, formData: FormData): Promise<WindowState> {
  // 1. Authorize
  await requireRole('admin');

  // 2. Validate
  const date = NewWindow.safeParse({ date: formData.get('date') });
  const times = Times.safeParse({ open: formData.get('open'), close: formData.get('close') });
  if (!date.success || !times.success) {
    return {
      errors: {
        ...(date.success ? {} : date.error.flatten().fieldErrors),
        ...(times.success ? {} : times.error.flatten().fieldErrors),
      },
      message: 'Please fix the highlighted fields.',
    };
  }
  const window = {
    start: storeDateTimeToDate(date.data.date, timeStringToMinutes(times.data.open)!),
    end: storeDateTimeToDate(date.data.date, timeStringToMinutes(times.data.close)!),
  };

  // 3. Write
  try {
    if ((await windowsOnDay(window.start)).some((other) => overlaps(other, window))) {
      return { errors: { open: ['This overlaps another pickup time on that day.'] }, message: 'Please fix the highlighted fields.' };
    }
    const windows = await getPickupWindowsCollection();
    await windows.insertOne({ _id: new ObjectId(), ...window });
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to add the pickup time.' };
  }

  // 4. Refresh (calendars and checkout show pickup times)
  revalidatePath('/', 'layout');
  return { done: true, message: `Added ${formatPickup(window.start, window.end)}.` };
}

// Change a window's times (formData: open, close) or delete it. If pending
// orders would be left without a window, nothing changes and the conflicts are
// returned. Submitting again with confirm=true and the ids of the orders the
// admin saw cancels those orders (emailing the students) and makes the change.
// It refuses if the affected orders are no longer exactly the ones shown.
async function changeWindow(id: string, replacementFor: ((window: PickupWindowDocument) => TimeRange) | null, formData: FormData): Promise<WindowState> {
  const _id = toObjectId(id);
  if (!_id) return { message: 'That pickup time no longer exists.' };
  const confirmed = formData.get('confirm') === 'true';
  const seen = new Set(formData.getAll('confirmedOrder').map(String));

  let cancelled: OrderDocument[] = [];
  try {
    const windows = await getPickupWindowsCollection();
    const window = await windows.findOne({ _id });
    if (!window) return { message: 'That pickup time no longer exists.' };
    const replacement = replacementFor ? replacementFor(window) : null;

    if (replacement && (await windowsOnDay(window.start, _id)).some((other) => overlaps(other, replacement))) {
      return { errors: { open: ['This overlaps another pickup time on that day.'] }, message: 'Please fix the highlighted fields.' };
    }

    const conflicts = await findConflicts(window, replacement);
    const sameAsSeen = conflicts.length === seen.size && conflicts.every((order) => seen.has(order._id.toString()));
    if (conflicts.length > 0 && !(confirmed && sameAsSeen)) {
      return {
        conflicts: conflicts.map(toConflict),
        message: confirmed
          ? 'The affected orders changed. Review them before continuing.'
          : `${conflicts.length === 1 ? 'An order is' : `${conflicts.length} orders are`} booked in the time you’re removing.`,
      };
    }

    // Cancel the affected orders and change the window together. Stock isn't
    // touched: pending orders only reserve it.
    await withTransaction(async (session) => {
      if (conflicts.length > 0) {
        const orders = await getOrdersCollection();
        await orders.deleteMany({ _id: { $in: conflicts.map((order) => order._id) }, status: 'pending' }, { session });
      }
      if (replacement) {
        await windows.updateOne({ _id }, { $set: replacement }, { session });
      } else {
        await windows.deleteOne({ _id }, { session });
      }
    });
    cancelled = conflicts;
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to change the pickup time.' };
  }

  // Tell each student after the response is sent.
  for (const order of cancelled) {
    after(() => sendOrderCancellation(order));
  }

  revalidatePath('/', 'layout');
  const suffix = cancelled.length > 0 ? ` Cancelled ${cancelled.length} order${cancelled.length === 1 ? '' : 's'} and emailed the student${cancelled.length === 1 ? '' : 's'}.` : '';
  return { done: true, message: `${replacementFor ? 'Saved.' : 'Deleted.'}${suffix}` };
}

export async function updatePickupWindow(id: string, prevState: WindowState, formData: FormData): Promise<WindowState> {
  await requireRole('admin');

  const times = Times.safeParse({ open: formData.get('open'), close: formData.get('close') });
  if (!times.success) {
    return { errors: times.error.flatten().fieldErrors, message: 'Please fix the highlighted fields.' };
  }
  // The window keeps its day; only the times change.
  return changeWindow(
    id,
    (window) => {
      const ymd = dateToStoreParts(window.start).ymd;
      return {
        start: storeDateTimeToDate(ymd, timeStringToMinutes(times.data.open)!),
        end: storeDateTimeToDate(ymd, timeStringToMinutes(times.data.close)!),
      };
    },
    formData,
  );
}

export async function deletePickupWindow(id: string, prevState: WindowState, formData: FormData): Promise<WindowState> {
  await requireRole('admin');
  return changeWindow(id, null, formData);
}
