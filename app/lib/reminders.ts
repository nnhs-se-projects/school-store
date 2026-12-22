// Pickup reminders: the email students get the day before their pickup.
// app/api/cron/pickup-reminders/route.ts runs sendDueReminders() every 5
// minutes (cron on the server calls it). This replaces the legacy app's
// setInterval in server.js.
import { getOrdersCollection } from '@/app/lib/db';
import { sendPickupReminder } from '@/app/lib/email';

// Email every pending order whose reminder time has come and whose pickup
// hasn't happened yet, once. Returns how many were due and how many were sent.
export async function sendDueReminders(now: Date = new Date()): Promise<{ checked: number; sent: number }> {
  const orders = await getOrdersCollection();
  const due = await orders
    .find({ status: 'pending', reminderAt: { $lte: now }, pickupStart: { $gt: now }, reminderSentAt: null })
    .sort({ pickupStart: 1 })
    .toArray();

  let sent = 0;
  for (const order of due) {
    // Claim the order before emailing: the update only matches while
    // reminderSentAt is still empty, so two runs at once (or a run while a
    // student moves their pickup) can't both send it.
    const claimed = await orders.updateOne(
      { _id: order._id, reminderSentAt: null },
      { $set: { reminderSentAt: new Date() } },
    );
    if (claimed.modifiedCount === 0) continue;

    if (await sendPickupReminder(order)) {
      sent++;
    } else {
      // Gmail failed: release the claim so the next run tries again.
      await orders.updateOne({ _id: order._id }, { $set: { reminderSentAt: null } });
    }
  }
  return { checked: due.length, sent };
}
