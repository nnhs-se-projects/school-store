# Data model and migration

The app uses the native `mongodb` driver with typed collections, as in the journal
(`getEntriesCollection()` → `Collection<EntryDocument>`).

Two kinds of type sit side by side:
- **Document types** (`ItemDocument`, `OrderDocument`, …) live in `app/lib/db.ts`. They
  are the shape stored in MongoDB: `ObjectId`, `Date`, `Binary`.
- **UI types** (`Item`, `Order`, …) live in `app/lib/definitions.ts`. They are the
  serializable shape that components receive: string ids, ISO date strings, integer
  cents. The data functions convert between the two with `toX(doc)`.

## Collections

The legacy database was written by Mongoose. Its collection names are the lowercased,
pluralized model names. The migration copies each legacy collection into its new
counterpart **in a new database**.

| New collection | Legacy collection | Change |
| --- | --- | --- |
| `items` | `items` | Price becomes cents. `sizes` becomes an array. The image becomes binary |
| `orders` | `orders` | Pickup becomes `Date`s. Money becomes cents. Status and reminder fields are renamed |
| `users` | `users` | The cart is slimmed to references |
| `pickupWindows` | `times` | One document per window instead of one per day |
| `staff` | `adminemails` + `volunteeremails` | Merged, with a `role` field |
| `emailTemplates` | `emailtexts` | Keyed by a stable id instead of a display name |
| `counters` | — | New: the order-number sequence |

### `items`

```ts
type ItemDocument = {
  _id: ObjectId;
  name: string;
  description: string;
  priceCents: number;                  // legacy price Decimal128 "12.50" -> 1250
  sizes: { name: string; stock: number }[];  // order preserved; unsized items have one entry named ONE_SIZE
  image?: { data: Binary; contentType: string; updatedAt: Date };
  createdAt: Date;
  updatedAt: Date;
};
```

- `sizes` was an object (`{ "S": 4, "M": 2 }`). It becomes an array so that the order
  is stable, size names can contain `.` or `$`, and stock can be updated atomically
  with `{ 'sizes.name': size }` + `$inc: { 'sizes.$.stock': delta }`.
- `ONE_SIZE = 'N/A'` (in `definitions.ts`) keeps the legacy name for unsized items, so
  existing orders still match. The UI hides the size picker when an item has only that
  size.
- `stock` is the **number of units physically on hand**. See the inventory rules below.

### `orders`

```ts
type OrderDocument = {
  _id: ObjectId;
  orderNumber: number;                 // unique, from counters
  userId: ObjectId | null;             // null only for migrated orders whose user is gone
  name: string;                        // snapshot at order time
  email: string;                       // lowercased
  items: {
    itemId: ObjectId;
    name: string;                      // snapshot
    size: string;
    quantity: number;
    unitPriceCents: number;            // snapshot
  }[];
  totalCents: number;                  // computed on the server
  note: string;                        // legacy orderNote
  status: 'pending' | 'completed';     // legacy orderStatus
  pickupStart: Date;                   // legacy date "YYYY-MM-DD" + period "9:00 AM - 9:30 AM"
  pickupEnd: Date;
  reminderAt: Date;                    // pickupStart - 24h (legacy sendReminderTime)
  reminderSentAt: Date | null;
  createdAt: Date;
  completedAt: Date | null;
};
```

### `users`

```ts
type UserDocument = {
  _id: ObjectId;
  googleId: string;                    // unique
  email: string;                       // unique, lowercased
  name: string;
  cart: { itemId: ObjectId; size: string; quantity: number }[];
  createdAt: Date;
  lastSignInAt: Date;
};
```

The legacy cart entries also copied `name`, `price` and `sizeIndex`. The port drops
them: the cart page reads the current name and price from `items`.

### `pickupWindows`

```ts
type PickupWindowDocument = { _id: ObjectId; start: Date; end: Date };
```

- Legacy `times` held one document per day (`date` at 12:00 server-local time) with an
  array of `{ openTime, closeTime }` strings in `"HH:MM"` 24-hour format. Each array
  element becomes one document.
- Students pick 30-minute slots inside a window. `slotsForWindow()` in
  `app/lib/pickup.ts` generates them, replacing the three copies in legacy code. An
  order's `pickupStart`/`pickupEnd` is one slot.
- A TTL index on `end` removes windows 30 days after they close. This replaces legacy
  `cleanupOldTimes()`, which deleted data whenever an admin opened the page.

### `staff`

```ts
type StaffDocument = { _id: string /* lowercased email */; role: 'volunteer' | 'admin' };
```

The permissions page still shows two lists (volunteers, admins). If an email appears in
both, admin wins. Students and teachers are not stored here: they are recognized by email
domain (`ORDERING_EMAIL_DOMAINS = ['stu.naperville203.org', 'naperville203.org']` in
`roles.ts`). The part of the email after `@` must equal one of them exactly; a suffix match
would also accept look-alike domains such as `notstu.naperville203.org`.

### `emailTemplates`

```ts
type EmailTemplateDocument = {
  _id: 'orderConfirmationStudent' | 'orderConfirmationStore' | 'orderCancellation' | 'pickupReminder';
  body: string;                        // may contain <student name>, <full order>, <order items>
  updatedAt: Date;
};
```

| `_id` | Legacy `name` |
| --- | --- |
| `orderConfirmationStudent` | `confirm student text` |
| `orderConfirmationStore` | `confirm store text` |
| `orderCancellation` | `cancel student text` |
| `pickupReminder` | `pickup reminder text` |

Subjects stay in code, as they are today. If a template is missing, `email.ts` falls back
to a default body. (The legacy code crashed when it found no confirmation or
cancellation template.)

### `counters`

```ts
type CounterDocument = { _id: 'orderNumber'; seq: number };
```

`nextOrderNumber()` calls
`findOneAndUpdate({ _id: 'orderNumber' }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: 'after' })`.
The migration seeds `seq` with the largest legacy order number, so new numbers never
collide with old ones.

## Indexes

`ensureIndexes()` in `app/lib/db.ts` creates these. Both `/seed` and the migration
call it, and it is safe to run again.

| Collection | Index | Why |
| --- | --- | --- |
| `users` | `{ email: 1 }` unique, `{ googleId: 1 }` unique | Sign-in upsert, lookups |
| `orders` | `{ orderNumber: 1 }` unique | Fixes collisions |
| `orders` | `{ status: 1, pickupStart: 1 }` | Dashboard order lists, reserved-quantity math |
| `orders` | `{ email: 1, pickupStart: -1 }` | "My orders" |
| `orders` | `{ status: 1, reminderAt: 1, reminderSentAt: 1 }` | Reminder cron query (replaces the legacy compound index) |
| `pickupWindows` | `{ start: 1 }` | Calendars and checkout |
| `pickupWindows` | `{ end: 1 }` with `expireAfterSeconds: 2592000` | Automatic cleanup (30 days) |

## Inventory rules

These are the legacy semantics, written down so they stay correct.

- `stock`: units on hand for an item size. Only the dashboard's +/- buttons and
  check-off change it.
- **Reserved**: the sum of `quantity` over **pending** orders for that item id + size.
  `fetchReservedQuantities()` computes it with an aggregation.
- **Available** = `stock − reserved`. This is the number the item page, cart and
  checkout use.
- **Placing an order** reserves stock; `stock` itself doesn't change. `placeOrder`
  re-checks availability for every line before inserting.
- **Checking off an order** (the student picked it up) moves it from pending to
  completed and decrements `stock` for each line. Both happen in one transaction, and
  the status change is conditional on `status: 'pending'`.
- **Cancelling or deleting a pending order** frees the reservation. `stock` doesn't
  change.
- **Deleting a completed order** removes history only. `stock` doesn't change.
- **Items and sizes in pending orders stay put.** An item can't be deleted, and a size
  can't be renamed or removed, while a pending order contains it; otherwise the order
  would lose track of it and check-off couldn't take it out of stock. Deleting an item
  also removes it from every cart.
- **Changing or deleting a pickup window** never touches stock. Pending orders that no
  longer fit in any window that day are cancelled (and emailed) only after the admin
  confirms the exact list.

At this store's volume, two students could still race for the last unit, because
availability is computed and not locked. That is acceptable. The check-off transaction
and the re-check in `placeOrder` cover the cases that actually happened.

## Time-zone rules

- `STORE_TIME_ZONE = 'America/Chicago'`.
- `pickup.ts` exports `storeDateTimeToDate(ymd, minutes)` and `dateToStoreParts(date)`,
  using `Intl.DateTimeFormat` with the explicit time zone. Nothing calls
  `new Date(y, m, d, h, min)`, which depends on the server's time zone.
- Display helpers in `utils.ts` always pass `timeZone: STORE_TIME_ZONE`.

## The `/seed` route (development only)

`app/seed/route.ts` is the same idea as in the journal. It returns 403 when
`NODE_ENV === 'production'`. Otherwise it:
- clears the collections above, except `staff` (so you stay an admin)
- inserts `placeholder-data.ts`: about 6 items (sized and unsized, using images from
  `public/img`), 3 pickup windows over the next week, a few pending and completed
  orders for fake `@stu.naperville203.org` students, all four email templates, and the
  counter
- calls `ensureIndexes()`

The seed does **not** add staff. The developer adds their own email as an admin with the
`--admin` flag on the migration script, or by inserting it in Atlas.

## Migration script: `scripts/migrate-from-legacy.ts`

Run it with:

```
npx tsx scripts/migrate-from-legacy.ts --from <legacyDb> --to <newDb> [--dry-run] [--force] [--admin you@naperville203.org]
```

- It reads `MONGODB_URI` from `.env.local` for the cluster. `--from` and `--to` name
  databases on that cluster.
- **It never writes to `--from`.** It refuses to run if `--to` already has data, unless
  `--force` is given, in which case it drops and rebuilds `--to`.
- `--dry-run` converts everything in memory and prints a report without writing.
- At the end it prints a report:
  - counts per collection, old → new
  - every document it had to guess about or skip, with the reason
  - totals to compare: the sum of `totalCents` and the number of pending orders

Conversions:

| Source | Rule |
| --- | --- |
| Any `Decimal128` price | `Math.round(Number(value.toString()) * 100)` |
| `items.sizes` object | `Object.entries` → `[{ name, stock }]`, in insertion order. A non-numeric stock becomes 0 and is reported |
| `items.image` data URL | Decode base64 → `Binary`. `contentType` comes from the data-URL header. `updatedAt` = migration time. An invalid or missing image is left out and reported |
| `orders.date` + `orders.period` | Parse `"YYYY-MM-DD"` and `"h:mm AM - h:mm PM"`. Accept the `"HH:MM - HH:MM"` 24-hour format too, as legacy `timeToMinutes` does. Convert with `storeDateTimeToDate`. Unparseable orders are reported, and get `pickupStart` = `pickupAt` if present |
| `orders.items[].price` (often missing) | Use the legacy line price if present, otherwise the item's current price. If the item no longer exists, use 0 and report it. `totalCents` always comes from the legacy `totalPrice`, so totals stay exact |
| `orders.orderStatus` | `'completed'` stays `'completed'`; anything else becomes `'pending'` |
| `orders.sendReminderTime` / `reminderSentAt` | Become `reminderAt` (computed if missing) / `reminderSentAt ?? null`. The cron query skips pickups that have already passed, so old orders are never emailed |
| `orders` → `userId` | Look up `users` by lowercased email. `null` if not found |
| `orders.orderNumber` duplicates | Keep the first. Give later duplicates new numbers from the counter, and report the mapping so volunteers can find them |
| `users.cart` | Keep `{ itemId, size, quantity }`. Drop entries whose item no longer exists |
| `times` | One `pickupWindows` document per array element. The day comes from `date` read in the store time zone (legacy dates are stored at noon, so this is safe) |
| `adminemails`, `volunteeremails` | `staff` documents, with admin winning. `--admin` adds or ensures one admin |
| `emailtexts` | Map the names as shown in the `emailTemplates` table above. Unknown names are reported |
| `_id`s of items, orders and users | Kept, so references and item URLs still work |
| `createdAt` (items, orders, users), `lastSignInAt` | The time inside the legacy `_id`. The legacy app didn't store them |
| `orders.completedAt` | `null`: the legacy app didn't record when an order was checked off |
| An order with no parseable period **and** no `pickupAt` | Its date at 12:00–12:30 PM, reported (one 2025 order stores `period: 4`, from before pickup times) |
| Legacy collections the code doesn't use (e.g. `splashcontents`) | Not migrated; reported with their document counts |
| Mongoose `__v` | Dropped |

Order on the day (server-admin's `docs/school-store-move.md` has the commands; see also
[phases.md](phases.md#phase-7--deployment-and-cleanup)):
1. Stop the legacy app for good, so no new orders arrive during the copy.
2. Deploy the new app, then run the migration from its folder
   (`/srv/apps/school-store/current`): `--dry-run` first, then for real into
   `school-store`.
3. Run `scripts/check-production.ts`, then try the site.

The legacy app isn't coming back, but its `test` database is never written to, so it
stays as a record of the data before the move.
