// One-time migration from the legacy Express app's database to the Next.js
// app's database. See "Migration script" in docs/next-port/data-model.md.
//
//   npx tsx scripts/migrate-from-legacy.ts --from <legacyDb> --to <newDb>
//       [--dry-run] [--force] [--admin you@naperville203.org]
//
// It reads MONGODB_URI for the cluster from .env.production.local (on the
// server) or .env.local (on a laptop); --from and --to name databases on that
// cluster. It never writes to --from. It refuses to write
// into a --to that already has data unless --force is given, which drops and
// rebuilds --to. --dry-run converts everything and prints the report without
// writing anything.
import { Binary, Db, Decimal128, ObjectId } from 'mongodb';
import { loadEnv } from './load-env';
import type {
  CounterDocument,
  EmailTemplateDocument,
  ItemDocument,
  OrderDocument,
  PickupWindowDocument,
  StaffDocument,
  UserDocument,
} from '@/app/lib/db';
import { EmailTemplateId, ONE_SIZE } from '@/app/lib/definitions';
import {
  dateToStoreParts,
  formatPickup,
  SLOT_MINUTES,
  storeDateTimeToDate,
  timeStringToMinutes,
} from '@/app/lib/pickup';

// ---------------------------------------------------------------------------
// Legacy document shapes, as Mongoose wrote them. Every field is optional
// because old documents don't always match the legacy schema.

type LegacyMoney = Decimal128 | number | string | null | undefined;

type LegacyItem = {
  _id: ObjectId;
  name?: string;
  price?: LegacyMoney;
  description?: string;
  image?: string;
  sizes?: Record<string, unknown>;
};

type LegacyLine = {
  itemId?: ObjectId;
  quantity?: number;
  size?: string;
  name?: string;
  price?: LegacyMoney;
};

type LegacyOrder = {
  _id: ObjectId;
  name?: string;
  email?: string;
  date?: string;
  period?: unknown;
  pickupAt?: Date;
  sendReminderTime?: Date;
  reminderSentAt?: Date;
  totalPrice?: LegacyMoney;
  orderNumber?: number;
  orderStatus?: string;
  orderNote?: string;
  items?: LegacyLine[];
};

type LegacyUser = {
  _id: ObjectId;
  email?: string;
  googleId?: string;
  name?: string;
  cart?: LegacyLine[];
};

type LegacyTime = {
  _id: ObjectId;
  date?: Date;
  times?: { openTime?: string; closeTime?: string }[];
};

type LegacyEmail = { _id: ObjectId; email?: string };
type LegacyEmailText = { _id: ObjectId; name?: string; text?: string };

// The legacy collections this script knows how to migrate.
const LEGACY_COLLECTIONS = [
  'items',
  'orders',
  'users',
  'times',
  'adminemails',
  'volunteeremails',
  'emailtexts',
];

const TEMPLATE_IDS_BY_LEGACY_NAME: Record<string, EmailTemplateId> = {
  'confirm student text': 'orderConfirmationStudent',
  'confirm store text': 'orderConfirmationStore',
  'cancel student text': 'orderCancellation',
  'pickup reminder text': 'pickupReminder',
};

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;

// ---------------------------------------------------------------------------
// Command line

type Options = {
  from: string;
  to: string;
  dryRun: boolean;
  force: boolean;
  admin: string | null;
};

function parseArgs(argv: string[]): Options {
  const options: Options = { from: '', to: '', dryRun: false, force: false, admin: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--from') options.from = argv[++i] ?? '';
    else if (arg === '--to') options.to = argv[++i] ?? '';
    else if (arg === '--admin') options.admin = (argv[++i] ?? '').trim().toLowerCase();
    else if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--force') options.force = true;
    else fail(`Unknown argument: ${arg}`);
  }
  if (!options.from || !options.to) {
    fail('Usage: npx tsx scripts/migrate-from-legacy.ts --from <legacyDb> --to <newDb> [--dry-run] [--force] [--admin email]');
  }
  if (options.from === options.to) fail('--from and --to must be different databases.');
  if (['admin', 'local', 'config'].includes(options.to)) fail(`--to cannot be the "${options.to}" database.`);
  if (options.admin !== null && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(options.admin)) {
    fail('--admin needs an email address.');
  }
  return options;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// The report: everything the script had to guess about or skip.

const notes: string[] = [];
function note(where: string, message: string) {
  notes.push(`[${where}] ${message}`);
}

// ---------------------------------------------------------------------------
// Conversions

// Decimal128 "12.50" (or a number or string) -> 1250. NaN if it isn't a number.
function toCents(value: LegacyMoney): number {
  if (value === null || value === undefined) return NaN;
  return Math.round(Number(value.toString()) * 100);
}

// "1:30 PM" -> 810, and "13:30" -> 810. Null if it is neither.
function parseClock(text: string): number | null {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(text.trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (minutes > 59) return null;
  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'PM' && hours !== 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;
  } else if (hours > 23) {
    return null;
  }
  return hours * 60 + minutes;
}

// "9:00 AM - 9:30 AM" (or "09:00 - 09:30") -> start and end minutes.
function parsePeriod(period: unknown): { start: number; end: number } | null {
  if (typeof period !== 'string') return null;
  const parts = period.split('-');
  if (parts.length !== 2) return null;
  const start = parseClock(parts[0]);
  const end = parseClock(parts[1]);
  if (start === null || end === null || end <= start) return null;
  return { start, end };
}

function isYmd(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function convertItem(legacy: LegacyItem, now: Date): ItemDocument {
  const where = `items "${legacy.name ?? legacy._id.toString()}"`;

  let priceCents = toCents(legacy.price);
  if (!Number.isFinite(priceCents) || priceCents < 0) {
    note(where, `price ${String(legacy.price)} is not a valid amount; set to $0.00`);
    priceCents = 0;
  }

  const sizes = Object.entries(legacy.sizes ?? {}).map(([name, stock]) => {
    const count = Number(stock);
    if (!Number.isInteger(count) || count < 0) {
      note(where, `stock for size "${name}" is ${JSON.stringify(stock)}; set to 0`);
      return { name, stock: 0 };
    }
    return { name, stock: count };
  });
  if (sizes.length === 0) {
    note(where, `has no sizes; gave it one size "${ONE_SIZE}" with 0 in stock`);
    sizes.push({ name: ONE_SIZE, stock: 0 });
  }

  const doc: ItemDocument = {
    _id: legacy._id,
    name: legacy.name ?? '(unnamed item)',
    description: legacy.description ?? '',
    priceCents,
    sizes,
    createdAt: legacy._id.getTimestamp(),
    updatedAt: now,
  };
  if (!legacy.name) note(where, 'has no name; named it "(unnamed item)"');

  const image = /^data:(image\/[\w.+-]+);base64,([\s\S]+)$/.exec(legacy.image ?? '');
  if (image) {
    doc.image = {
      data: new Binary(Buffer.from(image[2], 'base64')),
      contentType: image[1],
      updatedAt: now,
    };
  } else {
    note(where, legacy.image ? 'image is not a base64 data URL; left out' : 'has no image');
  }
  return doc;
}

// The pickup time of a legacy order: its date plus the start and end of its
// period, read on the store's clock.
function convertPickup(legacy: LegacyOrder, where: string): { start: Date; end: Date } {
  const period = parsePeriod(legacy.period);
  if (isYmd(legacy.date) && period) {
    const start = storeDateTimeToDate(legacy.date, period.start);
    const end = storeDateTimeToDate(legacy.date, period.end);
    if (legacy.pickupAt && legacy.pickupAt.getTime() !== start.getTime()) {
      const hours = (legacy.pickupAt.getTime() - start.getTime()) / (60 * MINUTE_MS);
      note(
        where,
        `legacy pickupAt is ${hours > 0 ? '+' : ''}${hours}h from its date and period ` +
          '(the legacy server time-zone bug, problem 16); used the date and period',
      );
    }
    return { start, end };
  }

  const shownPeriod = JSON.stringify(legacy.period);
  if (legacy.pickupAt) {
    note(where, `period ${shownPeriod} is not a time range; used legacy pickupAt and a ${SLOT_MINUTES}-minute slot`);
    return { start: legacy.pickupAt, end: new Date(legacy.pickupAt.getTime() + SLOT_MINUTES * MINUTE_MS) };
  }
  if (isYmd(legacy.date)) {
    note(where, `period ${shownPeriod} is not a time range and there is no pickupAt; used ${legacy.date} 12:00-12:30 PM as a placeholder`);
    return { start: storeDateTimeToDate(legacy.date, 12 * 60), end: storeDateTimeToDate(legacy.date, 12 * 60 + SLOT_MINUTES) };
  }
  const created = legacy._id.getTimestamp();
  note(where, `has no usable date or period; used the time the order was created`);
  return { start: created, end: new Date(created.getTime() + SLOT_MINUTES * MINUTE_MS) };
}

// ---------------------------------------------------------------------------

async function main() {
  const options = parseArgs(process.argv.slice(2));

  // Load the settings before the app's MongoDB client is imported, because
  // that module reads MONGODB_URI as soon as it loads.
  const envFile = loadEnv();
  if (!process.env.MONGODB_URI) {
    fail('MONGODB_URI is not set. Run this from the repo root, next to .env.local or .env.production.local.');
  }
  console.log(`Settings from ${envFile}.`);
  const { default: client } = await import('@/app/lib/mongodb');
  const { ensureIndexes } = await import('@/app/lib/db');

  await client.connect();
  try {
    const source = client.db(options.from);
    const target = client.db(options.to);
    const now = new Date();

    const sourceNames = (await source.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
    if (sourceNames.length === 0) fail(`The database "${options.from}" has no collections.`);
    for (const name of sourceNames.filter((n) => !LEGACY_COLLECTIONS.includes(n)).sort()) {
      const count = await source.collection(name).countDocuments();
      note(`legacy collection ${name}`, `not migrated (${count} documents; the legacy code doesn't use it)`);
    }

    // Read everything from the legacy database. Nothing is ever written to it.
    const read = <T,>(name: string) => source.collection(name).find({}).sort({ _id: 1 }).toArray() as Promise<T[]>;
    const [legacyItems, legacyOrders, legacyUsers, legacyTimes, legacyAdmins, legacyVolunteers, legacyTexts] =
      await Promise.all([
        read<LegacyItem>('items'),
        read<LegacyOrder>('orders'),
        read<LegacyUser>('users'),
        read<LegacyTime>('times'),
        read<LegacyEmail>('adminemails'),
        read<LegacyEmail>('volunteeremails'),
        read<LegacyEmailText>('emailtexts'),
      ]);

    // Items
    const items = legacyItems.map((item) => convertItem(item, now));
    const itemsById = new Map(items.map((item) => [item._id.toString(), item]));

    // Users (before orders, which link to them by email)
    const users: UserDocument[] = [];
    const seenEmails = new Set<string>();
    const seenGoogleIds = new Set<string>();
    let droppedCartLines = 0;
    for (const legacy of legacyUsers) {
      const where = `users ${legacy._id.toString()}`;
      const email = (legacy.email ?? '').trim().toLowerCase();
      if (!email || !legacy.googleId) {
        note(where, 'has no email or googleId; skipped');
        continue;
      }
      if (seenEmails.has(email) || seenGoogleIds.has(legacy.googleId)) {
        note(where, 'has the same email or googleId as an earlier user; skipped');
        continue;
      }
      seenEmails.add(email);
      seenGoogleIds.add(legacy.googleId);

      const cart: UserDocument['cart'] = [];
      for (const line of legacy.cart ?? []) {
        const quantity = Number(line.quantity);
        if (!line.itemId || !itemsById.has(line.itemId.toString()) || !(quantity > 0)) {
          droppedCartLines++;
          continue;
        }
        cart.push({ itemId: line.itemId, size: line.size || ONE_SIZE, quantity });
      }
      const createdAt = legacy._id.getTimestamp();
      users.push({
        _id: legacy._id,
        googleId: legacy.googleId,
        email,
        name: legacy.name ?? email,
        cart,
        createdAt,
        lastSignInAt: createdAt,
      });
    }
    if (droppedCartLines > 0) {
      note('users', `dropped ${droppedCartLines} cart line(s) for deleted items or with no quantity`);
    }
    const userIdsByEmail = new Map(users.map((user) => [user.email, user._id]));

    // Orders
    const orders: OrderDocument[] = [];
    const usedNumbers = new Set<number>();
    const needNewNumbers: OrderDocument[] = [];
    let pricedFromItem = 0;
    const linesNotAddingUp: number[] = [];
    const ordersWithoutUser: number[] = [];
    for (const legacy of legacyOrders) {
      const number = Number(legacy.orderNumber);
      const where = `orders #${Number.isInteger(number) ? number : legacy._id.toString()}`;

      const lines = (legacy.items ?? []).map((line) => {
        const item = line.itemId ? itemsById.get(line.itemId.toString()) : undefined;
        let unitPriceCents = toCents(line.price);
        if (!Number.isFinite(unitPriceCents)) {
          if (item) {
            unitPriceCents = item.priceCents;
            pricedFromItem++;
          } else {
            unitPriceCents = 0;
            note(where, `line "${line.name ?? '?'}" is for a deleted item and has no price; used $0.00`);
          }
        }
        if (!line.size) note(where, `line "${line.name ?? item?.name ?? '?'}" has no size; used "${ONE_SIZE}"`);
        if (!line.itemId) note(where, `line "${line.name ?? '?'}" has no itemId; gave it a placeholder id`);
        return {
          itemId: line.itemId ?? new ObjectId('000000000000000000000000'),
          name: line.name || item?.name || '(deleted item)',
          size: line.size || ONE_SIZE,
          quantity: Number(line.quantity) || 0,
          unitPriceCents,
        };
      });

      let totalCents = toCents(legacy.totalPrice);
      const linesCents = lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
      if (!Number.isFinite(totalCents)) {
        note(where, `totalPrice ${String(legacy.totalPrice)} is not a valid amount; used the sum of its lines`);
        totalCents = linesCents;
      } else if (totalCents !== linesCents && Number.isInteger(number)) {
        linesNotAddingUp.push(number);
      }

      let status: OrderDocument['status'] = 'pending';
      if (legacy.orderStatus === 'completed') status = 'completed';
      else if (legacy.orderStatus !== 'pending') note(where, `status ${JSON.stringify(legacy.orderStatus)} became "pending"`);

      const email = (legacy.email ?? '').trim().toLowerCase();
      const userId = userIdsByEmail.get(email) ?? null;
      if (!userId && Number.isInteger(number)) ordersWithoutUser.push(number);

      const pickup = convertPickup(legacy, where);
      const order: OrderDocument = {
        _id: legacy._id,
        orderNumber: number,
        userId,
        name: legacy.name ?? '',
        email,
        items: lines,
        totalCents,
        note: legacy.orderNote ?? '',
        status,
        pickupStart: pickup.start,
        pickupEnd: pickup.end,
        reminderAt: legacy.sendReminderTime ?? new Date(pickup.start.getTime() - DAY_MS),
        reminderSentAt: legacy.reminderSentAt ?? null,
        createdAt: legacy._id.getTimestamp(),
        completedAt: null, // the legacy app didn't record when an order was checked off
      };

      orders.push(order);
      if (!Number.isInteger(number) || usedNumbers.has(number)) {
        needNewNumbers.push(order); // numbered after every legacy number is known
      } else {
        usedNumbers.add(number);
      }
    }
    // Keep the first order with each number; give later duplicates new numbers
    // after the largest legacy one, so volunteers can still find them.
    let lastOrderNumber = Math.max(0, ...usedNumbers);
    for (const order of needNewNumbers) {
      const oldNumber = order.orderNumber;
      order.orderNumber = ++lastOrderNumber;
      note(`orders ${order._id.toString()}`, `order number ${oldNumber} was missing or already used; renumbered it #${order.orderNumber}`);
    }
    if (pricedFromItem > 0) {
      note('orders', `${pricedFromItem} line(s) had no stored price; used the item's current price. Order totals still come from the legacy totalPrice`);
    }
    linesNotAddingUp.sort((a, b) => a - b);
    if (linesNotAddingUp.length > 0) {
      note('orders', `${linesNotAddingUp.length} order(s) whose line prices don't add up to their total (prices changed since they were placed): #${linesNotAddingUp.join(', #')}`);
    }
    ordersWithoutUser.sort((a, b) => a - b);
    if (ordersWithoutUser.length > 0) {
      note('orders', `${ordersWithoutUser.length} order(s) with no matching user; userId is null: #${ordersWithoutUser.join(', #')}`);
    }

    // Pickup windows: one per open/close pair in each legacy day.
    const pickupWindows: PickupWindowDocument[] = [];
    for (const legacy of legacyTimes) {
      const where = `times ${legacy._id.toString()}`;
      if (!(legacy.date instanceof Date)) {
        note(where, 'has no date; skipped');
        continue;
      }
      // Legacy days are stored at noon, so reading them on the store's
      // calendar gives the right day whatever time zone wrote them.
      const ymd = dateToStoreParts(legacy.date).ymd;
      for (const time of legacy.times ?? []) {
        const open = timeStringToMinutes(time.openTime ?? '');
        const close = timeStringToMinutes(time.closeTime ?? '');
        if (open === null || close === null || close <= open) {
          note(where, `skipped ${ymd} ${time.openTime}-${time.closeTime}: not a valid time range`);
          continue;
        }
        pickupWindows.push({
          _id: new ObjectId(),
          start: storeDateTimeToDate(ymd, open),
          end: storeDateTimeToDate(ymd, close),
        });
      }
    }
    const expiringWindows = pickupWindows.filter((w) => now.getTime() - w.end.getTime() > 30 * DAY_MS).length;
    if (expiringWindows > 0) {
      note('times', `${expiringWindows} window(s) closed more than 30 days ago; the TTL index will remove them soon`);
    }

    // Staff: admins win over volunteers.
    const roles = new Map<string, StaffDocument['role']>();
    let inBoth = 0;
    for (const legacy of legacyVolunteers) {
      const email = (legacy.email ?? '').trim().toLowerCase();
      if (email) roles.set(email, 'volunteer');
    }
    for (const legacy of legacyAdmins) {
      const email = (legacy.email ?? '').trim().toLowerCase();
      if (!email) continue;
      if (roles.get(email) === 'volunteer') inBoth++;
      roles.set(email, 'admin');
    }
    if (inBoth > 0) note('staff', `${inBoth} email(s) were both admin and volunteer; kept them as admins`);
    if (options.admin) {
      note('staff', `${roles.get(options.admin) === 'admin' ? 'confirmed' : 'added'} --admin as an admin`);
      roles.set(options.admin, 'admin');
    }
    const staff: StaffDocument[] = [...roles].map(([email, role]) => ({ _id: email, role }));

    // Email templates
    const emailTemplates: EmailTemplateDocument[] = [];
    for (const legacy of legacyTexts) {
      const id = TEMPLATE_IDS_BY_LEGACY_NAME[legacy.name ?? ''];
      if (!id) {
        note(`emailtexts ${legacy._id.toString()}`, `unknown template name ${JSON.stringify(legacy.name)}; skipped`);
      } else if (emailTemplates.some((t) => t._id === id)) {
        note(`emailtexts ${legacy._id.toString()}`, `a second "${legacy.name}" template; skipped`);
      } else {
        emailTemplates.push({ _id: id, body: legacy.text ?? '', updatedAt: now });
      }
    }
    for (const [name, id] of Object.entries(TEMPLATE_IDS_BY_LEGACY_NAME)) {
      if (!emailTemplates.some((t) => t._id === id)) {
        note('emailtexts', `no "${name}" template; the app will use its default text`);
      }
    }

    // -----------------------------------------------------------------------
    // Report

    const legacySumCents = legacyOrders.reduce((sum, o) => sum + (Number.isFinite(toCents(o.totalPrice)) ? toCents(o.totalPrice) : 0), 0);
    const newSumCents = orders.reduce((sum, o) => sum + o.totalCents, 0);
    const legacyPending = legacyOrders.filter((o) => o.orderStatus !== 'completed').length;
    const newPending = orders.filter((o) => o.status === 'pending').length;
    const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;
    const row = (label: string, from: string | number, to: string | number) =>
      `  ${label.padEnd(44)} ${String(from).padStart(6)} -> ${to}`;

    console.log(`\nMigration ${options.dryRun ? 'DRY RUN (nothing written)' : 'report'}: "${options.from}" -> "${options.to}"\n`);
    console.log('Counts (legacy -> new)');
    console.log(row('items', legacyItems.length, items.length));
    console.log(row('orders', legacyOrders.length, orders.length));
    console.log(row('users', legacyUsers.length, users.length));
    console.log(row('times (days) -> pickupWindows', legacyTimes.length, pickupWindows.length));
    console.log(row('adminemails + volunteeremails -> staff', `${legacyAdmins.length}+${legacyVolunteers.length}`, staff.length));
    console.log(row('emailtexts -> emailTemplates', legacyTexts.length, emailTemplates.length));
    console.log(`  counters: new order numbers start at #${lastOrderNumber + 1}`);
    console.log('\nTotals to compare');
    console.log(`  sum of order totals: legacy ${dollars(legacySumCents)}, new ${dollars(newSumCents)}${legacySumCents === newSumCents ? ' (match)' : ' (DIFFERENT)'}`);
    console.log(`  pending orders:      legacy ${legacyPending}, new ${newPending}`);
    console.log('\nSample pickup times (compare with the legacy app)');
    // The three most recently placed orders.
    for (const order of [...orders].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 3)) {
      const legacy = legacyOrders.find((o) => o._id.equals(order._id))!;
      console.log(`  #${order.orderNumber}: legacy "${legacy.date} ${String(legacy.period)}" -> ${formatPickup(order.pickupStart, order.pickupEnd)}`);
    }
    console.log(`\nNotes (${notes.length})`);
    for (const line of notes) console.log(`  ${line}`);
    if (notes.length === 0) console.log('  none');

    if (options.dryRun) {
      console.log('\nDry run: nothing was written.');
      return;
    }

    // -----------------------------------------------------------------------
    // Write

    await guardTarget(target, options);
    // insertMany refuses an empty list, so skip collections with nothing to copy.
    if (items.length) await target.collection<ItemDocument>('items').insertMany(items);
    if (users.length) await target.collection<UserDocument>('users').insertMany(users);
    if (orders.length) await target.collection<OrderDocument>('orders').insertMany(orders);
    if (pickupWindows.length) await target.collection<PickupWindowDocument>('pickupWindows').insertMany(pickupWindows);
    if (staff.length) await target.collection<StaffDocument>('staff').insertMany(staff);
    if (emailTemplates.length) await target.collection<EmailTemplateDocument>('emailTemplates').insertMany(emailTemplates);
    await target.collection<CounterDocument>('counters').insertOne({ _id: 'orderNumber', seq: lastOrderNumber });
    await ensureIndexes(target);

    console.log(`\nWrote to "${options.to}":`);
    for (const name of ['items', 'users', 'orders', 'pickupWindows', 'staff', 'emailTemplates', 'counters']) {
      console.log(`  ${name.padEnd(16)} ${await target.collection(name).countDocuments()}`);
    }
  } finally {
    await client.close();
  }
}

// Refuse to write into a database that already has data, unless --force.
async function guardTarget(target: Db, options: Options) {
  const collections = await target.listCollections({}, { nameOnly: true }).toArray();
  let documents = 0;
  for (const { name } of collections) documents += await target.collection(name).countDocuments();
  if (documents === 0) return;
  if (!options.force) {
    fail(`\n"${options.to}" already has ${documents} documents. Nothing was written. Use --force to drop it and migrate again.`);
  }
  console.log(`\n--force: dropping "${options.to}" (${documents} documents) before writing.`);
  await target.dropDatabase();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
