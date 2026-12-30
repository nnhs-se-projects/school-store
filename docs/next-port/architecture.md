# Target architecture

**Guiding rule: if the journal app does something a certain way, the school store does
it the same way.** Every deviation is listed under
[Beyond the lessons](#beyond-the-lessons), with the reason for it.

## Stack

| Concern | Tool | Same as journal app? |
| --- | --- | --- |
| Framework | Next.js 16 App Router (`next dev`, `next build`, `next start`) | yes |
| Language | TypeScript (strict), `@/*` path alias | yes |
| Styling | Tailwind CSS 4, `clsx`, `@heroicons/react` | yes |
| Fonts | `next/font` (Inter + Lusitana, as in the journal) | yes |
| Auth | NextAuth v5 with the Google provider, JWT sessions, `proxy.ts` | yes, plus roles |
| Database | MongoDB Atlas through the native `mongodb` driver | yes |
| Validation | `zod` in server actions, `useActionState` in forms | yes |
| Search debounce | `use-debounce` | yes |
| Email | `nodemailer` with Gmail SMTP | new |
| HEIC photo conversion | `heic2any` (browser only) | new |
| Scripts | `tsx` (dev dependency) for `scripts/*.ts` | new |
| Lint | `eslint` 9 with `eslint-config-next` | yes |

Removed with the Express app: `express`, `express-session`, `ejs`, `mongoose`,
`google-auth-library`, `morgan`, `multer`, `socket.io` (never used), `webpack`,
`webpack-cli`, `nodemon`, `heic-convert`, `dotenv` (Next loads `.env.local` itself).

## Folder layout

```
app/
  layout.tsx                  root layout: fonts, global.css, metadata title template
  icon.png                    browser-tab icon (the Huskie mascot)
  (store)/                    storefront route group; its layout has the store header and footer
    layout.tsx
    page.tsx                  home: item grid, pickup-hours calendar, first-visit splash
    items/[id]/page.tsx       item page (+ not-found.tsx)
    cart/page.tsx
    cart/checkout/page.tsx
    cart/confirmation/page.tsx
    orders/page.tsx           "My orders" (current + previous)
    contact/page.tsx
    team/page.tsx
    access-denied/page.tsx
  login/page.tsx              standalone, like the journal's
  dashboard/                  volunteers and admins; sidenav layout, like the journal's
    layout.tsx
    (overview)/page.tsx       cards + upcoming pickups (+ loading.tsx)
    orders/page.tsx           pending orders: search + pagination (+ error.tsx)
    orders/completed/page.tsx
    inventory/page.tsx        adjust stock (+/-)
    inventory/list/page.tsx   read-only list, print, export
    items/page.tsx            admin
    items/create/page.tsx     admin
    items/[id]/edit/page.tsx  admin (+ not-found.tsx)
    pickup-times/page.tsx     admin
    permissions/page.tsx      admin
    emails/page.tsx           admin
  api/
    auth/[...nextauth]/route.ts
    items/[id]/image/route.ts       serves item images from MongoDB
    export/orders/route.ts          XLSX download (?status=pending|completed)
    export/inventory/route.ts       XLSX download
    cron/pickup-reminders/route.ts  called by cron on EC2
  seed/route.ts               development only: loads placeholder data
  lib/
    mongodb.ts                MongoClient singleton (copied from the journal)
    db.ts                     document types + typed collection getters
    definitions.ts            the types the UI uses (serializable: string ids, ISO dates, cents)
    roles.ts                  Role, ROLE_RANK, hasRole(), ORDERING_EMAIL_DOMAINS (no server code, so client components can use it)
    session.ts                getCurrentUser(), requireRole()
    data/                     reads, one file per area: items.ts, orders.ts, cart.ts,
                              pickup-windows.ts, staff.ts, email-templates.ts, stats.ts
    actions/                  writes ('use server'), one file per area: cart.ts, orders.ts,
                              items.ts, inventory.ts, pickup-windows.ts, permissions.ts,
                              email-templates.ts, auth.ts
    email.ts                  transporter, template substitution, send functions
    reminders.ts              sendDueReminders(), used by the cron route
    xlsx.ts                   XLSX writer (ported from legacy exportXLSX.js)
    pickup.ts                 store time zone, slot generation, wall-clock <-> Date helpers
    utils.ts                  formatCurrency, formatDateToLocal, generatePagination (from the journal)
    placeholder-data.ts       data for /seed
  ui/
    global.css  fonts.ts  button.tsx  app-logo.tsx  search.tsx  pagination.tsx  skeletons.tsx
    store/        header.tsx, footer.tsx, item-card.tsx, item-grid.tsx, pickup-calendar.tsx,
                  splash-modal.tsx, add-to-cart-form.tsx
    cart/         cart-table.tsx, checkout-form.tsx, pickup-time-picker.tsx
    orders/       my-orders.tsx, orders-table.tsx, order-items.tsx, buttons.tsx
    dashboard/    sidenav.tsx, nav-links.tsx, cards.tsx, upcoming-pickups.tsx
    inventory/    stock-table.tsx, buttons.tsx
    items/        item-form.tsx, sizes-editor.tsx, image-picker.tsx, buttons.tsx
    pickup-times/ calendar.tsx, window-form.tsx
    permissions/  permissions-form.tsx
    emails/       templates-form.tsx
auth.config.ts  auth.ts  proxy.ts  next.config.ts  eslint.config.mjs  tsconfig.json
.github/workflows/build.yml   builds each merge on GitHub for the server to install (see cutover.md)
public/img/                   mascot and storefront photo (from legacy assets/img)
scripts/                      migrate-from-legacy.ts, send-test-reminder.ts, check-production.ts,
                              load-env.ts (scripts read .env.production.local on a server, .env.local on a laptop)
legacy/                       the Express app, kept for reference until phase 7
```

**Where this differs from the journal:** the journal has a single `data.ts` and a single
`actions.ts`. The store has about seven areas, so both become folders with one file per
area. The pattern inside each file is exactly the journal's. The pagination component
moves from `ui/entries/` to `ui/` because several tables share it.

## Lesson → pattern → where it shows up

Lesson numbers follow the "finish lesson N" commits in se-ec-journal-app-next.

| Lesson | Pattern | Journal example | School store use |
| --- | --- | --- | --- |
| 2 CSS styling | Tailwind, `global.css`, `clsx` | `app/ui/global.css` | All styling. Brand colors are theme tokens. Tailwind's `print:` variant replaces the separate print page. |
| 3 Fonts and images | `next/font`, `next/image` | `app/ui/fonts.ts`, `app/page.tsx` | Storefront photos in `public/img`. Item images via `/api/items/[id]/image`. |
| 4 Layouts and pages | File-based routing, nested layouts | `app/dashboard/layout.tsx` | `(store)/layout.tsx` and `dashboard/layout.tsx` |
| 5 Navigation | `Link`, `usePathname` active links | `app/ui/dashboard/nav-links.tsx` | Dashboard sidenav and store header, with links filtered by role |
| 6 Database setup | `mongodb.ts`, `/seed` route | `app/lib/mongodb.ts`, `app/seed/route.ts` | Same, plus a migration script for the real data |
| 7 Fetching data | async server components that call data functions | `app/lib/data.ts` | `app/lib/data/*.ts` |
| 8 Static vs dynamic rendering | Dynamic rendering | — | Every store page reads the session or the database, so all are dynamic. Nothing special is needed. |
| 9 Streaming | `loading.tsx`, `<Suspense>`, skeletons, route groups | `app/dashboard/(overview)/` | Home item grid, dashboard cards, order tables |
| 10 Search and pagination | URL `searchParams`, `Search`, `Pagination` | `app/dashboard/entries/page.tsx` | Pending and completed orders, items list. `?offset=` on both pickup calendars. |
| 11 Mutating data | Server actions, `revalidatePath`, `redirect`, `.bind(null, id)` | `app/lib/actions.ts`, `app/ui/entries/buttons.tsx` | Every write: cart, checkout, check-off, stock, items, pickup times, permissions, templates |
| 12 Handling errors | try/catch, `error.tsx`, `notFound()` + `not-found.tsx` | `app/dashboard/entries/error.tsx` | Each dashboard section; missing item or order |
| 13 Accessibility | zod field errors + `useActionState`, `aria-describedby`, `aria-live` | `app/ui/entries/create-form.tsx` | Every form |
| 14 Authentication | NextAuth + Google, `auth.config.ts`, `proxy.ts` | `auth.ts`, `proxy.ts` | Same, plus roles (see below) |
| 15 Metadata | `metadata` export, title template | `app/layout.tsx` | Every page. Template `'%s | NNHS School Store'`. |

**Do not copy these from the journal:** the artificial 3-second delay in
`fetchPostFrequency`, the `console.log('Searching...')` in `search.tsx`, or the
`authorized()` callback that sends signed-in users away from public pages to
`/dashboard`. The storefront is public, and signed-in students shop on it.

## Conventions

### Server and client components

- Components are server components by default. Add `'use client'` only when a
  component needs browser state or events. In this app that means:
  - search box, pagination, active nav link
  - first-visit splash modal
  - size + quantity picker on the item page
  - dependent date → time picker at checkout and when changing a pickup
  - sizes editor and image picker on the item form
  - confirm-before-submit buttons
  - forms that use `useActionState`
- Show or hide content with plain HTML where possible. For example, the order rows
  that expand to show items use `<details>`/`<summary>`.

### Reading data (`app/lib/data/*.ts`)

- Only files in `app/lib/data/` read from MongoDB. Pages and server components
  call the `fetchX()` functions in them.
- Each function wraps its work in `try/catch`. It logs with
  `console.error('Database Error:', error)` and throws
  `new Error('Failed to fetch …')`, exactly as the journal does.
- Functions return the **UI types** from `definitions.ts`, built by a `toX(doc)`
  converter: `ObjectId` becomes a string, `Date` an ISO string, and money stays as
  integer cents. Raw documents never reach a component.
- Typed collection getters live in `app/lib/db.ts`, e.g. `getItemsCollection()`
  returns `Collection<ItemDocument>`. This is the journal's `getEntriesCollection()`,
  one per collection.
- Ids that come from a URL or a form go through `toObjectId(id)` in `db.ts`. It returns
  `null` for a malformed id, so the fetch function returns `null` and the page calls
  `notFound()` instead of crashing (problem 10).

### Writing data (`app/lib/actions/*.ts`)

Each file starts with `'use server'`. Every action follows the same five steps:

1. **Authorize:** `const user = await requireRole('volunteer')` (or `'student'` or
   `'admin'`).
2. **Validate:** a zod `safeParse` of the `FormData` and any bound arguments. On
   failure, return `{ errors, message }` (the journal's `State` type).
3. **Write:** run the database change in `try/catch`. On failure, return
   `{ message: 'Database Error: …' }`.
4. **Refresh:** call `revalidatePath()` for every page that shows the changed data.
5. **Navigate:** call `redirect()` only when the user should land on a different page.
   It goes outside the `try`, as in the journal.

Forms use `useActionState(action, initialState)` and show field errors under each
input with `aria-describedby`. Row buttons (check off, delete, +/-) use
`action.bind(null, id)` inside a small `<form>`, like the journal's `DeleteEntry`.

**React sends the form's fields, not the clicked button's.** A `<button name="x"
value="y">` that submits a form action does not add `x=y` to the `FormData`, as a plain
HTML form would. To send a flag from one button, give it its own `formAction` that sets
the field: `formAction={(formData) => { formData.set('confirm', 'true'); action(formData); }}`
(the pickup-times "Change anyway" button does this).

**Bound arguments come from the browser.** The values passed to `.bind()` are sent in
the request as plain JSON (for example `["<itemId>","Blue",-1]`), so anyone can change
them. Validate them in the action exactly like form fields: `adjustStock` accepts only
`1` or `-1`, and every id goes through `toObjectId()`.

### Money, dates and times

- **Money is integer cents everywhere**: in the database, in types and in forms (the form
  converts dollars to cents). Show it with `formatCurrency(cents)` from `utils.ts`, which
  the journal already has.
- **The store's time zone is `America/Chicago`** (`STORE_TIME_ZONE` in `pickup.ts`).
  Every conversion between "store wall-clock time" (e.g. 2027-01-12, 9:30 AM) and a
  `Date` goes through `pickup.ts`, which passes the time zone explicitly. No code
  depends on the server's local time zone. The server's app settings (server-admin's
  `apps/dev/school-store.conf`) also set `TZ=America/Chicago` so that log timestamps read
  naturally.

### Styling

- Brand tokens go in `app/ui/global.css` with Tailwind 4's `@theme`, all taken from the
  legacy CSS: `huskie-navy` `#002f55`, `huskie-blue` `#01447a`, `huskie-orange`
  `#ff4800` and `huskie-orange-light` `#ff6a2e` (hover). Use them as `bg-huskie-navy`,
  `text-huskie-orange` and so on.
- The storefront uses the brand colors. The dashboard uses the journal's neutral
  gray/blue palette.
- File names are kebab-case (`orders-table.tsx`) and components are PascalCase.
  Read functions are named `fetchX`; actions are verbs (`createItem`, `checkOffOrder`).

## Beyond the lessons

The journal doesn't cover these patterns, but the store needs them. Each is kept small
and confined to one place so students can use it without having to understand all of it.

### Roles and authorization

| Role | Who | Can |
| --- | --- | --- |
| `guest` | not signed in | browse the store and item pages |
| `visitor` | signed in with a non-district Google account | the same as guest (the cart link explains why they can't order) |
| `student` | signed in with an `@stu.naperville203.org` (student) or `@naperville203.org` (teacher) address | cart, checkout, "My orders" |
| `volunteer` | email is in the staff list as a volunteer | everything above, plus the dashboard: orders, check-off, inventory, exports |
| `admin` | email is in the staff list as an admin | everything, plus items, pickup times, permissions, email templates |

The roles are ranked, so `requireRole('volunteer')` also admits admins. A volunteer or
admin with a non-district address can still order, as today. As in the legacy app, the
`student` role includes teachers; the name is the legacy one. Domains must match exactly:
today any address ending in `naperville203.org` can order (see
[route-map.md](route-map.md#known-problems-fixed-by-the-port), problem 21).

- **`auth.config.ts`, `auth.ts` and `proxy.ts`** have the same shape as in the journal.
  `authorized()` requires sign-in for `/dashboard`, `/cart` and `/orders`, and leaves
  every other page public.
- **The session holds identity only** (email, name, Google id). The NextAuth `signIn`
  callback in `auth.ts` refuses emails Google hasn't verified (roles come from the
  email), then upserts the `users` document. A refused or failed sign-in returns to
  `/login?error=…`, which shows a message.
- **The role is looked up per request, not stored in the JWT.** `getCurrentUser()` in
  `app/lib/session.ts` calls `auth()`, then `fetchRoleForEmail()`, and is wrapped in
  React `cache()` so this happens once per request. Permission changes therefore take
  effect immediately. Today they only take effect at the next login.
- **`requireRole(minRole)`** redirects to `/login` when the user is signed out, and to
  `/access-denied` when the role is too low. Every protected page **and every action**
  calls it. (`proxy.ts` has already sent signed-out users to
  `/login?callbackUrl=…` for `/dashboard`, `/cart` and `/orders`.)
- **Layouts don't check access.** Next's authentication guide warns that layouts don't
  re-render on every navigation. The `(store)` and `dashboard` layouts only call
  `getCurrentUser()` to choose which links to show; each page calls `requireRole()`.
- The role ranks and `hasRole()` live in `app/lib/roles.ts`, which has no server code,
  so the dashboard's client-side nav links can filter by role too.
- **Hiding a link is not security.** The Next.js data-security guide
  (`node_modules/next/dist/docs/01-app/02-guides/data-security.md`) explains that
  actions can be called without the UI. That is exactly how today's unprotected routes
  are exposed.
- `forbidden()` and `unauthorized()` are still experimental in Next 16, so we don't
  use them.

### Email (`app/lib/email.ts`)

- There is one nodemailer Gmail transporter. It reads `EMAIL_USER` and `EMAIL_PASSWORD`;
  the sender address is no longer hardcoded.
- `renderTemplate(body, order, user)` keeps the legacy tokens `<student name>`,
  `<full order>` and `<order items>`, so the templates admins have already written
  keep working.
- The send functions are `sendOrderConfirmation`, `sendOrderCancellation` and
  `sendPickupReminder`. Each returns `true` or `false` and never throws into the
  calling action.
- With `EMAIL_MODE=log` (the default when `NODE_ENV !== 'production'`), messages are
  printed to the console instead of being sent.
- Checkout sends its emails inside `after()` from `next/server`, so placing an order
  doesn't wait on Gmail.

### Pickup reminders (`app/api/cron/pickup-reminders/route.ts`)

- A `POST` handler that returns `401` unless the request carries
  `Authorization: Bearer ${CRON_SECRET}`.
- It does what legacy `runOrderReminderCheck()` did: it finds pending orders where
  `reminderAt <= now < pickupStart` and `reminderSentAt` is not set, and sends each one a
  reminder. The logic is `sendDueReminders()` in `app/lib/reminders.ts`.
- Each order is **claimed before it is emailed**: a conditional update sets
  `reminderSentAt` only while it is still empty, and only the run that wins sends. So
  two runs at once never send two emails. If Gmail fails, the claim is released and the
  next run tries again. (The legacy code sent first and marked it afterwards.)
- The secret is compared with `timingSafeEqual`. Without `CRON_SECRET` set, the route
  refuses every request.
- It returns `{ checked, sent }` as JSON.
- A crontab entry on the server calls it every 5 minutes (step 9 of server-admin's
  `docs/school-store-move.md`). It reads the header from a private file, so the secret
  isn't visible in the process list.
- **Why not a `setInterval` inside the app** (legacy `server.js`, or Next's
  `instrumentation.ts`)? It is invisible, it starts twice under hot reload, and it
  can't be triggered by hand. A route handler is a pattern students already know from
  `/seed`, and anyone can run it with `curl`.

### Item images

- The item form's `image-picker.tsx` (client) converts HEIC files with `heic2any`.
  It then resizes the image on a canvas to at most 1200 px wide and re-encodes it as
  JPEG, as the legacy code does. The result goes into the form as a `File`.
- The action checks the type (`image/jpeg`, `image/png` or `image/webp`) and the size
  (≤ 2 MB). It stores `image: { data: Binary, contentType, updatedAt }` on the item.
- `next.config.ts` sets `experimental.serverActions.bodySizeLimit: '3mb'`. nginx needs
  `client_max_body_size` of at least that.
- List queries project `image` out, so item lists never load image bytes.
- `GET /api/items/[id]/image` returns the bytes with
  `Cache-Control: public, max-age=31536000, immutable`. Pages link to
  `/api/items/${id}/image?v=${updatedAt}`, so replacing an image changes the URL.
- Pages render images with `next/image`. `images.localPatterns` in `next.config.ts`
  allows `/api/items/**` and `/img/**`.

### XLSX export

- `app/lib/xlsx.ts` is a TypeScript port of the dependency-free legacy
  `exportXLSX.js`. Its `createXlsx(sheets)` takes rows of cells (numbers, strings or
  `null`) instead of raw XML, and escapes every string, so names like "Shirts & Hats"
  can't break the file.
- The orders export keeps the legacy two sheets ("Orders" and "Order Items", one column
  per item size). The inventory export is one flat table (item, size, price, in stock,
  in pending orders, available) instead of the legacy blocks of merged cells.
- `GET /api/export/orders?status=pending|completed` and `GET /api/export/inventory`
  call `requireRole('volunteer')`. They return the file with
  `Content-Disposition: attachment`, so the export button is a plain link. The old
  approach (a data URI inside JSON, then download it with JavaScript) is gone.

### What we deliberately left out

- **Mongoose.** See the decision in [README.md](README.md#decisions).
- **Real-time updates.** Socket.io was installed but never used. If a future feature
  needs live order updates, see the journal's `sse-realtime-example` branch
  (Server-Sent Events, no extra service).
- **JSON endpoints called with `fetch()` from browser scripts.** Server actions replace
  all of them.

## How to add a feature (for students)

Example: give items a "category" so the home page can group them.

1. **Data shape:** add `category: string` to `ItemDocument` (`app/lib/db.ts`) and to `Item`
   (`app/lib/definitions.ts`). Update `toItem()`. Decide what existing items get, then
   either add a one-off backfill to `scripts/` or treat a missing value as
   `'Uncategorized'` in `toItem()`.
2. **Read:** add or extend a function in `app/lib/data/items.ts`
   (e.g. `fetchItemsByCategory()`).
3. **Write:** add the field to the zod schema in `app/lib/actions/items.ts` and to the
   `$set` in `createItem`/`updateItem`.
4. **UI:** add the input to `app/ui/items/item-form.tsx`, with an error message slot as
   in the journal's `create-form.tsx`. Show the category on the home page.
5. **Authorize:** if you added a new page or action, call `requireRole()` at the top.
6. **Check:** `npm run lint`, `npm run build`, then click through the feature as each
   role that can reach it.
