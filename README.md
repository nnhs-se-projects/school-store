> **Port in progress.** This app is being rebuilt with Next.js, following the
> se-ec-journal-app-next lessons. See [docs/next-port/](docs/next-port/README.md) for the
> plan and its status. Until the cutover, the Express app described below lives in
> [`legacy/`](legacy/): run it with `cd legacy && npm install && npm start`
> (Node 24 or older: one of its dependencies crashes on Node 25+).

## Pickup reminders (new app)

Students get a reminder email the day before their pickup. The new app doesn't run a
timer; instead, cron on the server calls a protected route every 5 minutes, and the route
sends whatever reminders are due.

1. Put a long random `CRON_SECRET` in the app's environment file
   (`.env.production.local` on the server), e.g. from `openssl rand -hex 24`.
2. Save the header in a file only the cron user can read, so the secret doesn't show up
   in the process list:

   ```
   echo "Authorization: Bearer <CRON_SECRET>" > ~/.school-store-cron-header
   chmod 600 ~/.school-store-cron-header
   ```
3. Add this line with `crontab -e` (use the port the app runs on):

   ```
   */5 * * * * curl -fsS -X POST -H @$HOME/.school-store-cron-header http://127.0.0.1:8087/api/cron/pickup-reminders > /dev/null
   ```

To check a template or the email settings, send one reminder by hand:
`npx tsx scripts/send-test-reminder.ts --orderNumber=<number>` (or `--email=<address>`).
Like the app, it prints the email unless `EMAIL_MODE=send`.

# School Store App

# Description

The School Store App is a website that allows students to order school supplies online and schedule a time to pick up the supplies. Our group has created these functions so far:

**Volunteer and Admin functions**

- View and change in-person management
- Inventory sheet
- Order viewer (current and previous)

**User functions**

- Placing orders
- Viewing their current and previous orders

**Admin only functions**

- Manage sale items
- Manage pickup times
- Set Admin and Volunteer permissions
- Edit email text for emails that get sent out

# Start

Make sure to run "npm install" in the terminal
Your .env file needs to have 4 things in it, found in trello

1. The MONGO_URI
2. the SESSION_SECRET
3. the EMAIL_PASSWORD (google app password is a 16-character code in a 4x4 format (i.e. \_**\_ \_\_** \_**\_ \_\_**))
4. the GOOGLE_CLIENT_ID
   our project currently has two separate google client ID's, one for the live server and one for localhost.

# External services and platform requirements

- MongoDB
- Google OAUTH
- Node mailer
- Gmail SMTP

# Running the Project

To run the project open up the Run & Debug button on the left side of VS Code and then run the node server, and node client and a window should appear with the site. The website should be running on port 8087. All of the links on the head bar should work and send you to their specific page (some are hidden in for different auth levels, see next section).
Also, developers should contact a current admin (e.g. Mr. Callaghan or Mr. Schmit) to get admin access.

# Description of the Project’s Architecture

We have split up our route files into 5 different ones, they are disorganized but all work.

- [`router.js`](/legacy/server/routes/router.js): GET routes for the homepage and admin pages
- [`cart.js`](/legacy/server/routes/cart.js): All cart and order handling; cart adding and updating, order placing
- [`inventory.js`](/legacy/server/routes/inventory.js): Most inventory management
- [`size.js`](/legacy/server/routes/size.js): two routes for adding and deleting sizes
- [`auth.js`](/legacy/server/routes/auth.js): google auth route

There are also utility functions in [`legacy/server/utils/`](/legacy/server/utils/) that are used in different routes.

We have 3 roles for users that determine their clearance number: student, volunteer, and admin. A student is allowed to order items, a volunteer can check off orders in the manage inventory page, and the admins can add new items and adjust the inventory.

We have the following functions for our security middleware: isVolunteer, isAdmin, and isStudent. They each do exactly what they say and check to see if the user opening the file is a volunteer, admin, or student account. It is important to call these functions on pages that are only meant for certain levels of clearance.

We use a MongoDB database to store all of the information on our items and orders.

# What to Start Working on/Known issues

Refer to stories on Trello.

Have fun coding!
