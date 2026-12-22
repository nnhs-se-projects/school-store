// POST /api/cron/pickup-reminders: send the day-before pickup reminders that are due.
// Cron on the server calls it every 5 minutes; see "Pickup reminders" in README.md.
// It needs the header "Authorization: Bearer <CRON_SECRET>", so only cron (or
// someone who knows the secret) can run it. Try it by hand with:
//   curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/pickup-reminders
import { timingSafeEqual } from 'node:crypto';
import { sendDueReminders } from '@/app/lib/reminders';

// True when the request carries "Authorization: Bearer <CRON_SECRET>".
function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error('CRON_SECRET is not set, so pickup reminders are turned off.');
    return false;
  }
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get('authorization') ?? '');
  // Compare in constant time, so how long a wrong guess takes doesn't leak the secret.
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await sendDueReminders();
    if (result.checked > 0) {
      console.log(`Pickup reminders: ${result.sent} of ${result.checked} sent.`);
    }
    return Response.json(result);
  } catch (error) {
    console.error('Reminder Error:', error);
    return Response.json({ error: 'Failed to send pickup reminders.' }, { status: 500 });
  }
}
