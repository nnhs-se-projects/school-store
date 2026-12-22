# Cutover runbook (phase 7)

Step-by-step commands for moving the EC2 server from the legacy Express app to the
Next.js app. Run them in a terminal on the server unless a step says otherwise. Replace
anything in `<angle brackets>`.

**Which server:** the legacy store runs on the **dev server** (pm2 name
`schoolStoreDev`), so the cutover happens there: the new app replaces it on the same
port and domain. Moving to the production server later is a separate, shorter step; see
[Moving to the production server](#moving-to-the-production-server-later).

**What stays untouched, so you can roll back:** the legacy app's folder and pm2 entry
(only stopped), and its `test` database (the migration only reads it). The new app gets
its own folder and its own database.

## Before cutover day

### 1. Find the legacy app's details

```
pm2 ls                                  # note the legacy app's name
pm2 describe <legacy name> | grep -E "exec cwd|script path"
grep -rn "proxy_pass" /etc/nginx/       # which port nginx forwards the store's domain to
```

The legacy app listens on `PORT` from its `.env`, or 8087. The new app must use the
same port (the `args` line in `ecosystem.config.cjs`), so nginx needs no change.

From the legacy `.env` you will reuse:
- `MONGO_URI`: the same cluster, with a new database name, becomes `MONGODB_URI`.
- `EMAIL_PASSWORD`: the Gmail app password.

### 2. Google sign-in for the server's domain

In the Google Cloud console, open the OAuth client in `.env.local`
(`AUTH_GOOGLE_ID`), or create a new web client for production:
- Add the authorized redirect URI `https://<store domain>/api/auth/callback/google`.
- On the **OAuth consent screen**, the publishing status must be **In production**.
  While it says *Testing*, only the listed test users can sign in, so students
  would be refused.

### 3. Memory (the instance has about 1 GB)

Measured on a Mac: the running app uses about 250 MB, but `next build` peaked at
about 1.8 GB across its processes. Without swap, the build would be killed (exit code
137) or would squeeze the other pm2 apps.

On the dev server (2026-12-22): 957 MiB total, 287 MiB available, no swap, no
out-of-memory kills. The legacy store uses about 73 MB. Swapping it for the new app
(about 250 MB) leaves roughly 100 MiB free: enough for a dev server, with swap as the
cushion. Add 2 GB of swap once:

```
free -h
sudo dd if=/dev/zero of=/swapfile bs=1M count=2048
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h                                 # Swap: 2.0Gi
```

The build is slower on swap (a few minutes), but the running sites are unaffected.

### 4. Node

```
node -v                                 # needs 20.9 or newer; 22 or 24 also run the legacy app
```

### 5. Get the code in a new folder

```
cd ~
git clone https://github.com/nnhs-se-projects/school-store.git school-store-next
cd school-store-next
git checkout next-port                  # until next-port is merged into main
```

### 6. Settings: `.env.production.local`

Create `~/school-store-next/.env.production.local`. Next.js reads it when the app runs,
and the scripts read it too. It's ignored by git, so lock it down:
`chmod 600 .env.production.local`.

```
# Same cluster as the legacy MONGO_URI, with the new database name after the host:
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster host>/school-store?retryWrites=true&w=majority

# Generate: openssl rand -base64 32
AUTH_SECRET=
AUTH_GOOGLE_ID=
AUTH_GOOGLE_SECRET=
# nginx forwards the real host name; NextAuth needs this to trust it
AUTH_TRUST_HOST=true

EMAIL_USER=napervillenorthschoolstore@gmail.com
# The 16-character Gmail app password (EMAIL_PASSWORD in the legacy .env)
EMAIL_PASSWORD=
EMAIL_MODE=send

# Generate: openssl rand -hex 24
CRON_SECRET=
```

### 7. Build

```
cd ~/school-store-next
npm ci
npm run build
```

If the build stops with "Killed" or exit code 137, check that swap is on (`free -h`).

### 8. Rehearse

Run the new app on port 3000 against the **development** database, with email turned
off. Settings on the command line win over `.env.production.local`:

```
MONGODB_URI='<the school-store-dev URI from your laptop .env.local>' EMAIL_MODE=log \
  npx next start -p 3000 -H 127.0.0.1
```

On your laptop, open an SSH tunnel, then browse to http://localhost:3000. Google
sign-in works because `http://localhost:3000/api/auth/callback/google` is already a
redirect URI.

```
ssh -L 3000:127.0.0.1:3000 <user>@<server>
```

Click through the store, the dashboard and the admin pages. Stop it with Ctrl-C.

Then preview the real migration. It only reads:

```
npx tsx scripts/migrate-from-legacy.ts --from test --to school-store --dry-run
```

## Cutover (outside store hours)

1. **Announce** a short downtime.
2. **Back up** the legacy database. This is optional, since it's never written to, but
   cheap. `mongodump` comes with the MongoDB Database Tools; the free Atlas tier has
   no snapshots.

   ```
   mongodump --uri "<legacy MONGO_URI>" --db test --out ~/backups/school-store-$(date +%F)
   ```
3. **Stop the legacy app**, so no new orders arrive during the copy:

   ```
   pm2 stop <legacy name>
   ```
4. **Migrate** and read the report. The totals should match and the notes should look
   like the dry run's:

   ```
   cd ~/school-store-next
   npx tsx scripts/migrate-from-legacy.ts --from test --to school-store
   ```

   The legacy admin list comes along. Add `--admin <email>` to make sure an account is
   an admin.
5. **Check** the settings, the database and the Gmail login:

   ```
   npx tsx scripts/check-production.ts
   ```

   Fix anything marked PROBLEM before going on.
6. **Start** the app and save the pm2 list, so it comes back after a reboot:

   ```
   pm2 start ecosystem.config.cjs
   pm2 save
   pm2 logs school-store --lines 30          # "Ready in …", no errors
   ```
7. **nginx**: only if something is missing, add to the store's `server` block, then
   run `sudo nginx -t && sudo systemctl reload nginx`:

   ```
   client_max_body_size 5m;                 # item photos
   location / {
       proxy_pass http://127.0.0.1:<port>;
       proxy_set_header Host $host;
       proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
       proxy_set_header X-Forwarded-Proto $scheme;
   }
   ```
8. **Reminders**: set up cron as described under "Pickup reminders" in the root
   README, then try it once by hand:

   ```
   curl -fsS -X POST -H @$HOME/.school-store-cron-header http://127.0.0.1:<port>/api/cron/pickup-reminders
   ```

   It prints `{"checked":…,"sent":…}`.
9. **Smoke test** at `https://<store domain>`:
   - [ ] Sign in as an admin; the dashboard opens.
   - [ ] Pending orders and items match the migration report.
   - [ ] As a student or teacher account, place an order; the confirmation email
         arrives.
   - [ ] Check that order off; it moves to Completed and stock drops.
   - [ ] Upload an item photo from an iPhone (HEIC).
   - [ ] Cancel or delete the test order.

## Rollback

If something is wrong and can't be fixed quickly:

```
pm2 stop school-store
pm2 start <legacy name>
crontab -e                                   # remove the reminder line (the legacy app sends its own)
```

The legacy app comes back exactly as it was. Orders placed in the new app in the
meantime are only in the `school-store` database, so re-enter them by hand if needed.

## Deploying changes later

```
cd ~/school-store-next
git pull
npm ci
npm run build                                # the running app keeps serving meanwhile
pm2 reload school-store
```

After a deploy, a page that was already open may need a reload before its forms work
again.

## Moving to the production server later

Students use the dev server until other people start using an app; then it moves to
the production server. When the store is ready for everyone, run the same app on the
production server, against the same `school-store` database:

0. **Decide about test data.** Orders placed while the store was on the dev server move
   with the database. Delete the test ones (Completed orders → remove, or in Atlas), or
   keep them as history.

1. **Memory first.** On 2026-12-22 the production server had 146 MiB available, no swap,
   and three out-of-memory kills in its log (the latest on Dec 22) before the store was
   added. Add swap and resize it to 2 GB (e.g. t3.small) before deploying.
2. Steps 4–7 above on that server (Node, clone, `.env.production.local`, build). Use the
   same `MONGODB_URI`, a free port (`sudo ss -ltnp` shows what's taken) in
   `ecosystem.config.cjs`, and the same `CRON_SECRET` or a new one.
3. nginx: a new `server` block for the store's production domain (the snippet in step 7
   of the cutover), with an HTTPS certificate, e.g. from certbot.
4. Google: add `https://<production domain>/api/auth/callback/google` to the OAuth
   client's redirect URIs.
5. `pm2 start ecosystem.config.cjs && pm2 save`, install the cron line there, and smoke
   test.
6. Remove the cron line on the dev server (only one server should send reminders), then
   stop the app there or point the dev server at `school-store-dev`.

## After a week without problems

See "Cleanup" in [phases.md](phases.md#phase-7--ec2-cutover-and-cleanup): merge
`next-port` into `main`, switch the server folder to `main`, delete `legacy/` and the
legacy pm2 entry, rewrite the README for students, and move the architecture doc.
