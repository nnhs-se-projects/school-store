# Phases

Each phase is one PR from `port/phase-N-…` into `next-port`. A phase is finished when
all of these hold:

- `npm run lint` and `npm run build` pass.
- Every box in its **Done when** list has been checked by hand against the development
  database.
- The status table in [README.md](README.md#status) is updated.

When comparing behavior, run the legacy app from `legacy/` alongside.

Roles used in the checklists:
- a **student** account (`@stu.naperville203.org`, or a teacher's `@naperville203.org`)
- a **visitor** account (personal Gmail)
- a **volunteer**
- an **admin**

The teacher's own account can play admin, and accounts can be moved between staff roles
on the permissions page (phase 5) or directly in Atlas before then.

---

## Phase 0 — Scaffold

**Goal:** a Next.js app at the repo root, configured exactly like the journal app, with
the Express app preserved in `legacy/`.

Tasks:
1. Create the `next-port` branch from `main`.
2. `git mv` the Express app into `legacy/`:
   - `server.js`, `server/`, `views/`, `assets/`, `scripts/`, `dist/`
   - `file-upload.js`, `webpack.config.js`
   - `package.json`, `package-lock.json`, `.eslintrc.json`, `.prettierignore`

   `cd legacy && npm install && npm start` must still run it, with `legacy/.env`, on
   Node 24 or older (a legacy dependency, `buffer-equal-constant-time`, crashes on
   Node 25+ because `SlowBuffer` was removed).
3. Add the journal's config files at the root and adjust the names:
   - `package.json`: same dependency versions, plus `nodemailer`, `@types/nodemailer`,
     `heic2any` and `tsx`.
   - `tsconfig.json`, `eslint.config.mjs`, `postcss.config.mjs`, `next.config.ts`,
     `.gitignore`. Merge the `.gitignore`, and ignore `legacy/node_modules`.
   - `AGENTS.md`, plus `CLAUDE.md` containing `@AGENTS.md`.
   - `.vscode/` (launch, settings, extensions).
4. Copy the images the legacy views use (`Mascot.png`, `Store-Front-1440.jpg`) to
   `public/img/`, and `Huskie-Box.png` to `app/icon.png` (the browser-tab icon). The
   other files in `legacy/assets/img/` are unused.
5. Create the root shell:
   - `app/layout.tsx`, with the metadata template `'%s | NNHS School Store'`.
   - `app/ui/global.css`, with Tailwind and the brand `@theme` tokens.
   - `app/ui/fonts.ts`.
   - `app/ui/button.tsx`, from the journal.
6. Add a placeholder `page.tsx` for every page in
   [route-map.md](route-map.md#pages-get-routes-that-rendered-ejs), each just an `<h1>`.
   Add the two layouts (`(store)` and `dashboard`) with static links, so the whole URL
   structure can be clicked through from day one:
   - `app/ui/store/header.tsx` and `footer.tsx`
   - `app/ui/dashboard/sidenav.tsx` and `nav-links.tsx` (the journal's, with store links)
   - `app/ui/app-logo.tsx`, used by the sidenav and the login page
   - a placeholder `app/login/page.tsx`
7. Add `.env.example` (see [environment variables](#environment-variables)).
8. Add a short note at the top of `README.md`: "Port in progress — see docs/next-port/".

Done when:
- [x] `npm install && npm run dev` serves `http://localhost:3000`, and every placeholder
      page in the route map loads from the nav.
- [x] `npm run lint` and `npm run build` pass.
- [x] The legacy app still starts from `legacy/` on port 8087.
- [x] `package.json` versions match se-ec-journal-app-next.

## Phase 1 — Data layer, seed, migration

**Goal:** typed access to every collection, a development seed, and a migration that
has been rehearsed on a copy of production.

Tasks:
1. Write the database plumbing in `app/lib/`:
   - `mongodb.ts`, copied from the journal.
   - `db.ts`: the document types, `getXCollection()` getters and `ensureIndexes()`.
   - `definitions.ts`: the UI types and `ONE_SIZE`.
2. Add the pure helpers:
   - `app/lib/utils.ts`, from the journal.
   - `app/lib/pickup.ts`: `STORE_TIME_ZONE`, `storeDateTimeToDate`, `dateToStoreParts`,
     `slotsForWindow`, `formatPickup`.
3. Write the reads the later phases need first, in `app/lib/data/`:
   - `items.ts` (list without images, by id)
   - `pickup-windows.ts` (range)
   - `stats.ts` (`fetchStoreStats`)
   - `orders.ts` (`fetchReservedQuantities`)
4. Add the seed:
   - `app/lib/placeholder-data.ts`
   - `app/seed/route.ts`, which returns 403 in production
5. Write `scripts/migrate-from-legacy.ts` to the spec in
   [data-model.md](data-model.md#migration-script-scriptsmigrate-from-legacyts).
6. Rehearse the migration:
   1. Dry-run it from the legacy `test` database. The script only reads `--from`, and
      `test` is the test server's data, not production, so no copy is needed first.
   2. Run the migration into `school-store-dev`.
   3. Review the report with the teacher.

Done when:
- [x] `/seed` on an empty database returns counts. Running it again gives the same result.
- [ ] The `--dry-run` report on the legacy data has been reviewed. Every reported
      anomaly has a decision: fix the rule, or accept it.
- [x] After the real run into `school-store-dev`:
  - [x] the document counts match the report
  - [x] the sum of `totalCents` matches the legacy sum of `totalPrice` × 100
  - [x] three spot-checked orders show the same pickup time as in the legacy app
- [x] Running the migration again without `--force` refuses to overwrite.

## Phase 2 — Auth, roles, layouts and navigation

**Goal:** Google sign-in, per-request roles, and the two real layouts with
role-filtered navigation.

Tasks:
1. Add the auth files:
   - `auth.config.ts`, `auth.ts`, `proxy.ts`
   - `app/api/auth/[...nextauth]/route.ts`
   - `app/login/page.tsx`, `app/ui/login-form.tsx` (shaped like the journal's)
2. Upsert `users` in the NextAuth `signIn` callback (email lowercased, `lastSignInAt`).
3. Add role lookups:
   - `app/lib/data/staff.ts`: `fetchRoleForEmail`, `fetchStaff`.
   - `app/lib/roles.ts`: `Role`, `ROLE_RANK`, `hasRole()`, `ORDERING_EMAIL_DOMAINS`.
   - `app/lib/session.ts`: `getCurrentUser()` (wrapped in React `cache()`),
     `requireRole()`.
4. Make the store navigation (static since phase 0) role-aware:
   - `app/ui/store/header.tsx`: links by role; sign-in button or sign-out form; a
     `<details>` mobile menu.
   - `(store)/layout.tsx` passes the current user to the header.
5. Make the dashboard navigation (static since phase 0) role-aware:
   - `app/ui/dashboard/sidenav.tsx`, `nav-links.tsx`: tag each link with its minimum
     role, and add the journal's sign-out button.
   - `dashboard/layout.tsx` reads the role for the links. Every dashboard page calls
     `requireRole('volunteer')` (layouts don't re-render on navigation, so they can't
     guard pages).
   - Replace the placeholder login page with the journal's `LoginForm`.
6. Add `app/(store)/access-denied/page.tsx`.
7. Put `requireRole('admin')` in each admin placeholder page now, and
   `requireRole('student')` in the cart and "My orders" placeholders, so the gating is
   in place before those pages are built.

Done when:
- [ ] Signed out: the storefront loads. `/dashboard`, `/cart` and `/orders` redirect to
      `/login` and come back after sign-in.
- [x] Student account: the Cart and My orders links show. `/dashboard` shows Access
      denied.
- [x] Visitor account: no Cart link (or one that explains why). `/cart` shows Access
      denied.
- [x] Add the student's email as a volunteer in Atlas, then reload **without signing
      out**: dashboard links appear. Admin links stay hidden, and `/dashboard/items`
      shows Access denied.
- [x] Admin: all links show.

  (Checked with test session cookies signed with `AUTH_SECRET`, for fake emails. The
  boxes below need a real Google sign-in.)
- [ ] Sign out returns to `/` signed out.
- [ ] A `users` document is created on first sign-in and not duplicated on the second.

## Phase 3 — Storefront

**Goal:** everything a student does, from browsing to "My orders", plus the emails
those flows send.

Tasks:
1. Write `app/lib/email.ts`:
   - transporter, `renderTemplate`
   - `sendOrderConfirmation`, `sendOrderCancellation`
   - `EMAIL_MODE`
2. Add `app/api/items/[id]/image/route.ts`, and `images.localPatterns` in
   `next.config.ts`.
3. Build the home page:
   - hero with branding, and a "Shop now" link to `#items`
   - pickup-hours calendar: 2 weeks, `?offset=-1..1`, server-rendered
   - item grid inside `<Suspense>` with a skeleton
   - splash modal: a client component shown on the first visit (cookie), with the
     stats from `fetchStoreStats()`
4. Build the item page:
   - `notFound()` for bad ids
   - `add-to-cart-form.tsx`, a client component: size select → quantity select capped
     at `min(10, available)`, and "Out of stock" disabling
   - the `addToCart` action
   - a "Sign in as a student to order" message for other roles
5. Build the cart:
   - read-only page with warnings for removed items and reduced availability
   - the `updateCartQuantity` and `removeFromCart` actions
   - a checkout link, disabled while there are warnings or the cart is empty
6. Build checkout:
   - `pickup-time-picker.tsx`: date → 30-minute slots from the windows between tomorrow
     and 14 days out
   - an order note
   - a required checkbox: "I will pay in cash at pickup" (replaces `confirm()`)
   - the `placeOrder` action:
     1. validate the slot and stock
     2. get the next order number
     3. insert the order and clear the cart in one transaction
     4. send emails in `after()`
     5. redirect to `/cart/confirmation?order=N`
7. Build "My orders": current and previous orders, plus the `cancelMyOrder` and
   `changeMyPickupTime` actions (the latter reuses the picker). As in legacy, if the
   reminder was already sent, changing the time re-sends it at once.
   `sendPickupReminder` may land here early.
8. Port the contact and team pages. Ask the teacher what the contact page should say.

Done when:
- [x] The home page shows items with images, prices as `$12.50`, and the pickup
      calendar with working ◀ ▶. The splash shows once per browser.
- [x] View page source: no `data:image` anywhere.
- [x] Item page: the quantity choices respect stock minus pending orders. A size with
      none available is disabled. `/items/not-an-id` gives a 404 page.
- [x] As a student, add two sizes to the cart, change a quantity, remove one, and check
      out with a slot and a note:
  - [x] the confirmation page shows the order number
  - [x] the console (`EMAIL_MODE=log`) shows the student and store emails
  - [x] the cart is empty
- [x] In a second window, as admin, lower stock below a quantity already in the cart:
      the cart shows a warning and checkout refuses. (Stock was lowered in the database;
      the admin page comes in phase 4.)
- [x] "My orders": the new order is listed. Change its pickup to another valid slot,
      then cancel it. A completed order shows under Previous and can't be changed.
- [x] As a visitor, the cart and checkout actions are refused, even when called by
      replaying the request with the browser dev tools.

  (Checked in headless Chrome with a fake student's session cookie. The phase 3 PR lists
  each step.)

## Phase 4 — Volunteer dashboard

**Goal:** everything a volunteer does at the store counter.

Tasks:
1. Build the overview: cards (pending orders, pickups today, total orders, items picked up),
   an upcoming-pickups list, `loading.tsx`, and skeletons.
2. Build the orders pages:
   - `orders-table.tsx`, shared by pending and completed via a `status` prop.
   - Search on name, email or order number, using the journal's `Search` +
     `Pagination` and `ITEMS_PER_PAGE`.
   - The items in each order expand with `<details>`.
   - Show the order note.
3. Add the order actions:
   - `checkOffOrder`, in a transaction (see
     [inventory rules](data-model.md#inventory-rules))
   - `deleteOrder`, which emails the student when the order was pending
   - confirm-before-submit buttons
4. Build inventory:
   - Stock table per item and size: stock, reserved, available.
   - +/- forms bound to `adjustStock(itemId, size, ±1)`. The update is atomic `$inc`,
     and never goes below 0.
5. Build the inventory list: read-only, a Print button (`window.print()`), and
   `print:hidden` on the sidenav and buttons.
6. Write `app/lib/xlsx.ts` (ported, with XML escaping) and add
   `/api/export/orders?status=…` and `/api/export/inventory`.
7. Add `error.tsx` in `dashboard/orders/` and `dashboard/inventory/`.

Done when:
- [x] The overview card numbers match a manual count in Atlas.
- [x] Pending orders: searching by part of a name, an email, or an order number
      filters the list. Pagination works with 7 or more orders (seed more if needed).
- [x] Check off an order: it moves to Completed, and its item stock drops by its
      quantities. Check-off is refused when the same order is checked off from a second
      tab.
- [x] Delete a pending order: the cancellation email is logged.
- [x] Clicking + then − twice quickly on inventory ends at the right number. Stock
      never goes below 0.
- [ ] Both XLSX exports open in Excel and Google Sheets. One item has `&` in its name.
      (Google Sheets and Numbers: checked by the teacher. They also open in Python's
      openpyxl and macOS Quick Look, with `&` and `<` intact. Excel not checked yet.)
- [x] As a student, `/api/export/orders` shows Access denied, and the
      `checkOffOrder` action is refused.
- [x] The print preview of the inventory list shows no nav and no buttons.

## Phase 5 — Admin

**Goal:** everything only admins do.

Tasks:
1. Build the items pages:
   - A list with edit and delete. Delete is blocked, with a message, while the item is
     in a pending order.
   - `item-form.tsx`, shared by create and edit, with `useActionState` and zod. Price is
     entered in dollars and stored in cents.
   - `sizes-editor.tsx`: a "Comes in sizes" toggle; add and remove rows of name +
     stock; at least one size, unique names; unsized items use `ONE_SIZE`.
   - `image-picker.tsx`: HEIC conversion, a 1200 px JPEG resize, and a preview.
   - The `createItem`, `updateItem` and `deleteItem` actions.
   - `bodySizeLimit: '3mb'` in `next.config.ts`.
2. Build pickup times:
   - A 2-week calendar with `?offset`, plus an add-window form: date, open and close,
     with close after open and no overlap on the same day.
   - Edit and delete per window. Run the conflict check against pending orders. If
     there are conflicts, show the affected orders and student emails with "Change
     anyway". That button cancels those orders, emails the students, and applies the
     change. Stock is not touched.
3. Build permissions: two textareas (volunteers, admins) with one email per line or
   comma-separated. Validate the emails, remove duplicates, lowercase them, and refuse
   an empty admin list (and removing your own admin access).
4. Build email templates: four textareas with token help (`<student name>`,
   `<full order>`, `<order items>`) and the `saveEmailTemplates` action.

Done when:
- [x] Create a sized item with an iPhone HEIC photo and an unsized item with a PNG.
      Both show correctly on the storefront. (The HEIC was made with macOS `sips`. A
      photo straight from an iPhone needs a phone that can sign in, and Google sign-in
      doesn't work from a phone to a development Mac, so try one after the cutover.)
- [x] Edit the price, rename a size and replace the image. The storefront updates and
      the new image appears (the URL changes).
- [x] Deleting an item that is in a pending order is refused with a message. Deleting an
      item that isn't in one works.
- [x] Add a window tomorrow. It appears at checkout as 30-minute slots.
- [x] Shorten a window that has a pending order. The conflict screen lists that student.
      "Change anyway" cancels the order, logs the email, and leaves stock unchanged.
- [x] Permissions: add a volunteer, and that account gets dashboard access on its next
      page load. Saving an empty admin list is refused.
- [x] Edit the confirmation template and place an order. The logged email uses the new
      text with the tokens filled in.
- [x] As a volunteer, every admin page and admin action is refused.

## Phase 6 — Pickup reminders

**Goal:** reminder emails without an in-process timer.

Tasks:
1. Add `sendPickupReminder` to `email.ts` if phase 3 didn't already.
2. Write `app/api/cron/pickup-reminders/route.ts` to the
   [spec](architecture.md#pickup-reminders-appapicronpickup-reminders-routets).
3. Write `scripts/send-test-reminder.ts`, a port of `testPickupReminderEmail.js`:
   `--orderNumber=` or `--email=`.
4. Document the crontab line and `CRON_SECRET` in the README. The line reads the header
   from a file only the cron user can read, so the secret isn't in the process list:

   ```
   */5 * * * * curl -fsS -X POST -H @$HOME/.school-store-cron-header http://127.0.0.1:<port>/api/cron/pickup-reminders > /dev/null
   ```

Done when:
- [x] `curl -X POST` with no header returns `401`, and with the wrong secret returns `401`.
- [x] Create an order whose pickup is less than 24 h away. The first call returns
      `{"sent":1}` and logs the email. The second call returns `{"sent":0}`.
- [x] Orders whose pickup has passed, completed orders, and orders whose reminder was
      already sent are not emailed.
- [x] The test script sends a reminder for a given order number.

## Phase 7 — Deployment and cleanup

**Goal:** the Next.js store runs on the new development server from GitHub builds, with
the legacy data; the legacy app is retired; then the legacy code is removed.

The server side belongs to the **server-admin** repo: its
[docs/school-store-move.md](https://github.com/NNHSComputerScience/server-admin/blob/main/docs/school-store-move.md)
has every command. [cutover.md](cutover.md) explains how the store fits in. The legacy
app doesn't need to keep running, so there is no rollback to it.

Prepared in the repo (PR #81):
1. `.github/workflows/build.yml`: builds on GitHub and publishes `build-N` releases
   (a copy of server-admin's `app-workflow/build.yml`, building `next-port` for now).
2. `scripts/check-production.ts`: checks the settings (including `AUTH_URL`), the
   database, admins, indexes and the Gmail login, without printing secrets.
3. `scripts/load-env.ts`: the scripts read `.env.production.local` on a server (the
   deploy script links it to `settings.env`) and `.env.local` on a laptop.
4. No `ecosystem.config.cjs`: server-admin's `deploy` script writes the pm2 settings.

The move (in server-admin's order):
1. Merge PR #81; the first build appears under Releases.
2. Google: the redirect URI `https://schoolstoredev.nnhsse.org/api/auth/callback/google`,
   and a published consent screen.
3. Atlas: allow the new server's Elastic IP.
4. Settings in `/srv/apps/school-store/shared/settings.env`, with `EMAIL_MODE=log`.
5. Stop the legacy app for good: `sudo pm2 stop schoolStoreDev && sudo pm2 save` on the
   old development server.
6. `deploy school-store`, then the migration (`--dry-run` first, `--from test --to
   school-store`) and `check-production.ts`.
7. Point `schoolstoredev` at the new server in DreamHost, and run `add-site school-store`.
8. Try it, then set `EMAIL_MODE=send`.
9. Cron: the reminders line and `deploy --auto`.

Done when:
- [ ] `https://schoolstoredev.nnhsse.org` serves the new store with the migrated items,
      orders and staff, and Google sign-in works there.
- [ ] An order placed there is confirmed by email, checked off, and its reminder is
      sent by the cron route.
- [ ] A merge into `next-port` reaches the server by itself within about ten minutes.
- [ ] An item photo uploaded straight from an iPhone shows correctly.

Cleanup (once the store has run on the new server without problems):
1. Merge `next-port` into `main`. Change `build.yml`'s branch back to `main`.
2. Delete `legacy/` and the legacy `.env` keys (`MONGO_URI`, `SESSION_SECRET`,
   `GOOGLE_CLIENT_ID`), and remove `schoolStoreDev` from the old server's pm2 list.
3. Rewrite `README.md` for students: what the app does, setup (`.env.local`, the dev
   database, `/seed`), roles and how to get them, how a merge gets deployed, a link to
   the architecture doc, and the "How to add a feature" walkthrough.
4. Move `docs/next-port/architecture.md` to `docs/architecture.md`. Mark the rest of
   `docs/next-port/` as historical.
5. Rewrite the open Trello stories against the new structure.

Cleanup is done when:
- [ ] `main` contains no Express code. `npm run lint` and `npm run build` pass on `main`.
- [ ] A student who has finished the journal lessons can follow the README to a
      running local copy without help.

---

## Environment variables

`.env.example` (phase 0). Development uses `.env.local`. On a server the settings live
in `/srv/apps/school-store/shared/settings.env`, which the deploy script links into each
version as `.env.production.local`.

```
# MongoDB Atlas. Include the database name, e.g. .../school-store-dev?retryWrites=true
MONGODB_URI=

# NextAuth (generate with: npx auth secret)
AUTH_SECRET=
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
# Servers only (behind nginx):
# AUTH_TRUST_HOST=true
# AUTH_URL=https://schoolstoredev.nnhsse.org

# Email (Gmail account + 16-character app password)
EMAIL_USER=napervillenorthschoolstore@gmail.com
EMAIL_PASSWORD=
# log = print emails to the console (default outside production); send = really send
EMAIL_MODE=log

# Shared secret for /api/cron/pickup-reminders
CRON_SECRET=
```
