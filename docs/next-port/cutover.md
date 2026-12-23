# Deploying the store (phase 7)

The servers are run from the **server-admin** repo
([NNHSComputerScience/server-admin](https://github.com/NNHSComputerScience/server-admin)).
The step-by-step move of this store is its
[docs/school-store-move.md](https://github.com/NNHSComputerScience/server-admin/blob/main/docs/school-store-move.md).
Follow that page for every server command. This page explains what the store repo
provides and why.

## Where it runs

| | |
| --- | --- |
| Server | the new development server, `se-dev` (t3.small: 2 GB of memory plus 2 GB of swap, Ubuntu 24.04, Node 24) |
| Address | `https://schoolstoredev.nnhsse.org` |
| Port | 8087, reached only through nginx |
| Database | `school-store`, on the same Atlas cluster as the legacy `test` database |
| Settings | `/srv/apps/school-store/shared/settings.env` on the server (linked into each version as `.env.production.local`) |

Students use the development server until other people start using an app, then it moves
to the production server. That move is a later step in server-admin, not part of this
port.

**The legacy app is retired.** It doesn't need to run anymore. The move stops it
(`sudo pm2 stop schoolStoreDev` on the old development server) before copying its
data, and there is no plan to go back to it. Its `test` database is only ever read,
so it stays as a record.

## How a change reaches the server

1. A merge into `next-port` (into `main`, once the port merges) runs
   `.github/workflows/build.yml` on GitHub. It builds the app there and publishes it as
   a release named `build-N`. Pull requests are only built, as a check.
2. Every five minutes, cron on `se-dev` runs `deploy --auto`, which downloads a new
   build, runs `npm ci`, starts it with pm2 and checks that `/login` answers. If it
   doesn't, the previous version keeps running.
3. The `deploy` script writes the pm2 settings itself (port, `TZ=America/Chicago`, a
   500 MB memory limit). That's why the repo has no `ecosystem.config.cjs`.

Building on GitHub also settles the memory question. `next build` peaked at about
1.8 GB on a Mac; the running app uses about 250 MB. The server never builds.

## What the store repo provides

| File | Used in the move for |
| --- | --- |
| `.github/workflows/build.yml` | The builds the server installs (a copy of server-admin's `app-workflow/build.yml`, building `next-port`) |
| `scripts/migrate-from-legacy.ts` | Copying the legacy `test` database into `school-store` (see [data-model.md](data-model.md#migration-script-scriptsmigrate-from-legacyts)); run `--dry-run` first |
| `scripts/check-production.ts` | Checking the settings (including `AUTH_URL`), the database, admins, indexes and the Gmail login, without printing secrets |
| `app/api/cron/pickup-reminders/route.ts` | The reminders cron calls every five minutes, with the `CRON_SECRET` header |
| `scripts/send-test-reminder.ts` | Sending one reminder by hand to test a template |

The scripts read `.env.production.local` when it exists (on a server) and `.env.local`
otherwise (on a laptop). On the server, run them in `/srv/apps/school-store/current`.

## Settings the store needs

server-admin's move lists the file. Two lines matter more than they look:
- `AUTH_URL=https://schoolstoredev.nnhsse.org`. The app listens on 127.0.0.1 behind
  nginx, so without this line Google sends people back to `localhost`.
  `check-production.ts` refuses a missing one.
- `EMAIL_MODE`: `log` until the site has been tried, then `send`.

Google needs `https://schoolstoredev.nnhsse.org/api/auth/callback/google` as a redirect
URI, and the OAuth consent screen must be published ("In production"), or students are
refused.

## After the move

See "Cleanup" in [phases.md](phases.md#phase-7--deployment-and-cleanup).
