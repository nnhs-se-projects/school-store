// Send one pickup reminder by hand, to check the template and email settings.
// It doesn't record the reminder as sent.
//
//   npx tsx scripts/send-test-reminder.ts --orderNumber=991075
//   npx tsx scripts/send-test-reminder.ts --email=student@stu.naperville203.org
//
// Like the app, it only prints the email unless EMAIL_MODE=send (in the settings
// file, or on the command line: EMAIL_MODE=send npx tsx scripts/send-test-reminder.ts ...).
// On the server, where NODE_ENV isn't production for scripts, set EMAIL_MODE=send
// in .env.production.local.

import { loadEnv } from './load-env';

function argValue(name: string): string | null {
  const arg = process.argv.find((entry) => entry.startsWith(`--${name}=`));
  return arg ? arg.slice(name.length + 3) : null;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function main() {
  const orderNumber = argValue('orderNumber');
  const email = argValue('email');
  if (!orderNumber && !email) {
    fail('Usage: npx tsx scripts/send-test-reminder.ts --orderNumber=<number> | --email=<address>');
  }

  // Load the settings before the app's MongoDB client is imported, because
  // that module reads MONGODB_URI as soon as it loads.
  loadEnv();
  if (!process.env.MONGODB_URI) {
    fail('MONGODB_URI is not set. Run this from the repo root, next to .env.local or .env.production.local.');
  }
  const { default: client } = await import('@/app/lib/mongodb');
  const { getOrdersCollection } = await import('@/app/lib/db');
  const { sendPickupReminder } = await import('@/app/lib/email');
  const { formatPickup } = await import('@/app/lib/pickup');

  try {
    const orders = await getOrdersCollection();
    // By number: that order. By email: their soonest pending order.
    const order = orderNumber
      ? await orders.findOne({ orderNumber: Number(orderNumber) })
      : await orders.findOne({ email: email!.toLowerCase(), status: 'pending' }, { sort: { pickupStart: 1 } });
    if (!order) fail('No matching order found.');

    console.log(
      `Sending a test pickup reminder for order #${order.orderNumber} to ${order.email} ` +
        `(pickup ${formatPickup(order.pickupStart, order.pickupEnd)}, EMAIL_MODE=${process.env.EMAIL_MODE ?? 'log'}).`,
    );
    if (!(await sendPickupReminder(order))) fail('The reminder could not be sent. Check the email settings in .env.local.');
    console.log('Done.');
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
