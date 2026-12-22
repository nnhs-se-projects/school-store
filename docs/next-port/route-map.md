# Route map: Express → Next.js

Every route, view and browser script in the Express app, and what replaces it.
"Role" is the minimum role required (see
[architecture.md](architecture.md#roles-and-authorization)). The **Fixes** column refers
to the numbered [known problems](#known-problems-fixed-by-the-port) at the bottom of this
page.

Legacy paths below are relative to `legacy/` once phase 0 has moved the Express app.

## Pages (GET routes that rendered EJS)

| Legacy route | Legacy view + script | New page | Role | Phase | Fixes |
| --- | --- | --- | --- | --- | --- |
| `GET /` | `homePage.ejs`, `splashPage.ejs`, `homePage.js`, `splashPage.js` | `app/(store)/page.tsx` | guest | 3 | 14, 17 |
| `GET /item/:id` | `itemPage.ejs`, `itemPage.js` | `app/(store)/items/[id]/page.tsx` | guest (adding to cart needs student) | 3 | 6, 10 |
| `GET /cart` | `cart.ejs`, `cart.js` | `app/(store)/cart/page.tsx` | student | 3 | 9 |
| `GET /cart/checkout` | `checkoutPage.ejs`, `checkout.js` | `app/(store)/cart/checkout/page.tsx` | student | 3 | 4 |
| `GET /cart/confirmation` | `confirmationPage.ejs` | `app/(store)/cart/confirmation/page.tsx` | student | 3 | |
| `GET /userOrderView/:googleId` | `userOrderView.ejs`, `userOrderView.js` | `app/(store)/orders/page.tsx` (no id in the URL; the session supplies it) | student | 3 | |
| `GET /contact` | `contact.ejs` (empty today) | `app/(store)/contact/page.tsx` (store email + location; content to confirm) | guest | 3 | |
| `GET /team` | `team.ejs` | `app/(store)/team/page.tsx` | guest | 3 | |
| `GET /admin` | `admin.ejs` (link hub) | `app/dashboard/(overview)/page.tsx` (cards + upcoming pickups; the sidenav replaces the link hub) | volunteer | 2, 4 | |
| `GET /orderViewer` | `orderViewer.ejs`, `orderViewer.js` | `app/dashboard/orders/page.tsx` (search + pagination) | volunteer | 4 | |
| `GET /completedOrderViewer` | `completedOrderViewer.ejs`, `completedOrderViewer.js` | `app/dashboard/orders/completed/page.tsx` | volunteer | 4 | |
| `GET /inventoryManagement` | `inventoryManagement.ejs`, `inventoryManagement.js` | `app/dashboard/inventory/page.tsx` | volunteer | 4 | 6 |
| `GET /inventorylist` | `inventorylist.ejs`, `inventorylist.js` | `app/dashboard/inventory/list/page.tsx` | volunteer | 4 | |
| `GET /inventorylistprint` | `inventorylistprint.ejs` | Removed. A Print button on the list page plus Tailwind `print:hidden` on the sidenav | volunteer | 4 | |
| `GET /manageItems` | `manageItems.ejs` | `app/dashboard/items/page.tsx` | admin | 5 | |
| `GET /addItem` | `addItem.ejs`, `addItem.js` (webpack bundle) | `app/dashboard/items/create/page.tsx` | admin | 5 | |
| `GET /editItem/:id` | `editItem.ejs`, `editItem.js` (webpack bundle) | `app/dashboard/items/[id]/edit/page.tsx` | admin | 5 | 10 |
| `GET /setTimes` | `setTimes.ejs` | `app/dashboard/pickup-times/page.tsx` (`?offset=-1..1`) | admin | 5 | 13 |
| `GET /setPermissions`, `GET /setAdmins` | `setPermissions.ejs` | `app/dashboard/permissions/page.tsx` | admin | 5 | |
| `GET /editEmails` | `editEmail.ejs`, `editEmail.js` | `app/dashboard/emails/page.tsx` | admin | 5 | |
| (error responses) | `errorPage.ejs` | `error.tsx`, `not-found.tsx`, `app/(store)/access-denied/page.tsx`, and form-level messages from `useActionState` | — | 2–5 | |

## Writes (POST/PUT/DELETE routes → server actions)

| Legacy route | New server action (`app/lib/actions/…`) | Role | Phase | Fixes |
| --- | --- | --- | --- | --- |
| `POST /auth` (Google Identity Services credential) | NextAuth Google provider: `/api/auth/[...nextauth]` + `authenticate()` in `actions/auth.ts` | — | 2 | 21 |
| `GET /logout` | `signOut()` in a form, as in the journal's sidenav | — | 2 | |
| `POST /cart/add` | `cart.addToCart(itemId, formData)` | student | 3 | 6 |
| `POST /cart/updateQuant` | `cart.updateCartQuantity(itemId, size, formData)`, `cart.removeFromCart(itemId, size)` | student | 3 | 3 |
| `POST /cart/order` | `orders.placeOrder(formData)` | student | 3 | 3, 8, 9, 16 |
| `POST /userDeleteOrder` | `orders.cancelMyOrder(orderId)` | student | 3 | 11 |
| `POST /userChangePickupTime` | `orders.changeMyPickupTime(orderId, formData)` | student | 3 | 11, 16 |
| `POST /checkOffOrder` | `orders.checkOffOrder(orderId)` | volunteer | 4 | 2, 5 |
| `POST /deleteOrder` | `orders.deleteOrder(orderId)` (sends the cancellation email if the order is pending) | volunteer | 4 | |
| `POST /inventoryManagement` | `inventory.adjustStock(itemId, size, delta)` | volunteer | 4 | 6 |
| `POST /addItem` | `items.createItem(formData)` | admin | 5 | 1 |
| `POST /editItem/:id` | `items.updateItem(itemId, formData)` | admin | 5 | 1 |
| `GET /deleteItem/:id` | `items.deleteItem(itemId)` (form POST with confirm) | admin | 5 | 12 |
| `PUT /:id` (sets `quantity`, a field that doesn't exist) | Removed | — | 0 | 1, 18 |
| `POST /size/addSize/:id`, `DELETE /size/deleteSize/:id/:size` (no client calls them) | Removed. The sizes editor in the item form covers this | — | 0 | 1, 18 |
| `POST /setTimes` | `pickupWindows.createPickupWindow(formData)` | admin | 5 | |
| `POST /editTime` | `pickupWindows.updatePickupWindow(windowId, prevState, formData)` and `deletePickupWindow(windowId, prevState, formData)`. If orders would be affected, they return `{ conflicts }` so the form can show the affected orders and a "Change anyway" button that resubmits with `confirm=true` and the ids of the orders shown | admin | 5 | 7, 13 |
| `POST /editTime/override` | The same actions with `confirm=true`: cancel the affected pending orders and email the students. They refuse if the affected orders are no longer exactly the ones the admin saw | admin | 5 | 7 |
| `POST /setPermissions/volunteers`, `POST /setVolunteers`, `POST /setPermissions/admins`, `POST /setAdmins` | `permissions.savePermissions(formData)`: one form with both lists, saved in one transaction | admin | 5 | 19 |
| `POST /editEmail` | `emailTemplates.saveEmailTemplates(formData)` | admin | 5 | |

## JSON and file endpoints (→ route handlers or server components)

| Legacy route | Replacement | Role | Phase | Fixes |
| --- | --- | --- | --- | --- |
| `GET /api/stats` (splash popup) | Removed. The home page calls `fetchStoreStats()` (an aggregation) during server rendering | guest | 3 | 14 |
| `GET /orderViewer/xlsx` | `GET /api/export/orders?status=pending` | volunteer | 4 | 15 |
| `GET /completedOrderViewer/xlsx` | `GET /api/export/orders?status=completed` | volunteer | 4 | 15 |
| `GET /inventorylist/xlsx` | `GET /api/export/inventory` | volunteer | 4 | 15 |
| (item images inlined as data URLs) | `GET /api/items/[id]/image` | guest | 3 | 17 |
| (`setInterval` in `server.js` → `reminderScheduler.js`) | `POST /api/cron/pickup-reminders` + crontab | secret | 6 | |

## Other files

| Legacy file | Fate |
| --- | --- |
| `server.js` | Replaced by Next itself. The session middleware is replaced by NextAuth, the scheduler by the cron route |
| `server/database/connection.js` | `app/lib/mongodb.ts` |
| `server/model/*.js` | `app/lib/db.ts` + `app/lib/definitions.ts` (see [data-model.md](data-model.md)) |
| `server/utils/sendEmail.js` | `app/lib/email.ts` |
| `server/utils/exportXLSX.js` | `app/lib/xlsx.ts` |
| `server/utils/reminderScheduler.js` | `app/api/cron/pickup-reminders/route.ts` |
| Time helpers duplicated in `router.js`, `cart.js` and `checkout.js` (`timeToMinutes`, `parsePickupTime`, slot generation) | One copy, in `app/lib/pickup.ts` |
| `getItemsInOrders` / `formatItemNameAndSize` (duplicated in `router.js` and `cart.js`) | `fetchReservedQuantities()` in `app/lib/data/orders.ts`, keyed by item id + size |
| `isAdmin` / `isVolunteer` / `isStudent` (duplicated in `router.js` and `cart.js`) | `requireRole()` in `app/lib/session.ts` |
| `views/include/_header.ejs`, `_footer.ejs`, `navbar.js` | `app/ui/store/header.tsx`, `footer.tsx`. A `<details>` element replaces the mobile menu toggle |
| `views/pageTemplate.ejs` | Removed (it was a template for new views) |
| `assets/css/*.css` | Tailwind classes. Brand colors become theme tokens |
| `assets/img/*` | `public/img/*` |
| `assets/js/auth.js` | Removed (NextAuth) |
| `assets/js/createEntry.js` | Removed (left over from the journal starter) |
| `file-upload.js` (multer) | Removed (never mounted) |
| `webpack.config.js`, `dist/` | Removed. Next bundles `heic2any` into the client component |
| `scripts/testPickupReminderEmail.js` | `scripts/send-test-reminder.ts` |
| `scripts/updateOrderReminderTimes.js` | Removed. The migration sets `reminderAt` on every order |
| `.eslintrc.json`, `.prettierignore` | `eslint.config.mjs` from the journal |
| `.vscode/launch.json` | The journal's version (`npm run dev`, Chrome on port 3000) |

## Known problems fixed by the port

These are in today's code. The port fixes each one in the phase listed above.

1. **No authorization on item writes.** `POST /addItem`, `POST /editItem/:id`,
   `PUT /:id` (mounted at the root, so it matches any path) and the `/size/*` routes have
   no middleware. Anyone can create or change items.
2. **No authorization on `POST /checkOffOrder`.** Anyone can mark orders completed and
   reduce stock.
3. **Trusting the browser.** `POST /cart/updateQuant` and `POST /cart/order` take
   `googleId` from the request body and don't require a login, so anyone with a
   googleId can change that user's cart or place orders as them. `/cart/order` also
   trusts `totalCost` from the browser. The port takes identity from the session and
   computes the total on the server from current prices.
4. **The checkout page needs only a login, not the student role.**
5. **Check-off can run twice.** A double click, or two volunteers at once, decrements
   stock twice. The handler also uses the order before checking that it exists (a
   crash), and crashes if an ordered item has since been deleted. The port fixes this
   with a conditional update (`status: 'pending'` → `'completed'`) and stock
   decrements, both inside one transaction.
6. **Non-atomic, name-keyed inventory.** The +/- handler reads the whole `sizes` object
   and writes it back, so concurrent clicks lose updates. Reserved quantities are keyed
   by item **name** + size, so renaming an item breaks the math. The port uses `$inc` on
   the one size, and keys by item id.
7. **The pickup-time override inflates stock.** It "restores" stock for pending orders,
   but pending orders never decremented stock in the first place.
8. **Order numbers can collide.** They are random from 0 to 999,999, with no unique
   index. The port uses a sequential counter plus a unique index.
9. **No stock check at checkout, and a cart page that writes during GET.** The order is
   saved without re-checking availability. The cart page silently edits the cart while
   rendering. The port makes the cart page read-only (it shows warnings and limits) and
   has `placeOrder` re-validate stock and the pickup slot.
10. **Bad ids crash the server.** `/item/:id` and `/editItem/:id` throw for unknown or
    malformed ids. Express 4 doesn't catch errors thrown in async handlers, so the
    rejection goes unhandled, and on current Node versions that ends the process until
    pm2 restarts it. Several other handlers have the same weakness. In the port,
    Next.js catches errors, and pages call `notFound()`.
11. **Problems with the "My orders" actions.** `/userDeleteOrder` reads `order.email`
    before checking that the order exists. `/userChangePickupTime` accepts any
    date/time, even when the store is closed, and works on completed orders. The port
    allows only pending orders, and only slots the store actually offers.
12. **Deleting on a GET link.** `GET /deleteItem/:id` deletes when a link is visited
    (link prefetchers and crawlers can trigger it), even if pending orders contain the
    item. The port uses a POST action with a confirm, and blocks the delete while the
    item is in a pending order.
13. **Fragile pickup-time editing.** Windows are edited by array index inside a per-day
    document, so two admins can edit the wrong slot. Viewing `GET /setTimes` deletes
    data as a side effect. The port stores one document per window, edits by `_id`,
    and lets a TTL index clean up.
14. **`/api/stats` loads every order into memory** to count them. The port uses an
    aggregation.
15. **XLSX export doesn't escape `&` or `<`** in item or student names, which corrupts
    the file.
16. **Pickup times depend on the server's time zone.** `parsePickupTime` uses the
    machine's local time zone. On a UTC server, the pickup and reminder times are off by
    5–6 hours. The port uses an explicit `America/Chicago`.
17. **Item images are inlined as base64** in every page that lists items, so the home
    page grows by the full image size for each item.
18. **Dead code and dependencies:** `socket.io`, `heic-convert`, multer's
    `file-upload.js`, `createEntry.js`, the `/size` routes, `PUT /:id`, references to
    `item.quantity` (no such field), and `pageTemplate.ejs`.
19. **An admin list saved empty locks everyone out.** The port refuses to save an empty
    admin list.
20. **Email.** The sender address is hardcoded. A development copy of the database
    emails real students. The port uses `EMAIL_USER` and `EMAIL_MODE=log` in development.
21. **The student check is a bare suffix match.** `domain.endsWith("naperville203.org")`
    accepts student accounts (`@stu.naperville203.org`) and teacher accounts
    (`@naperville203.org`), as intended, but also any other domain ending in those
    letters, such as `notnaperville203.org`. The port compares the domain to each of
    `stu.naperville203.org` and `naperville203.org` exactly.
