# Porting the School Store to Next.js

## Why

Software engineering students first work through the lessons in
[se-ec-journal-app-next](https://github.com/NNHSComputerScience/se-ec-journal-app-next)
(Next.js App Router, TypeScript, Tailwind, NextAuth, MongoDB). Some of them then
build new features for this school store. This port rebuilds the store on that same
stack, file layout and set of patterns. Students who finish the lessons should be
able to open this repo, recognize how it works, and spend their time on features
instead of learning a second architecture (the current Express + EJS + Mongoose app).

## Status

Planning is done (2026-12-20). Phases 0–6 are merged (2026-12-22). Phase 7 is prepared
(2026-12-23): the store moves to the new development server with server-admin's
[docs/school-store-move.md](https://github.com/NNHSComputerScience/server-admin/blob/main/docs/school-store-move.md);
[cutover.md](cutover.md) explains how the store fits in.

| Phase | PR | Status |
| --- | --- | --- |
| 0. Scaffold the Next.js app, move Express to `legacy/` | [#74](https://github.com/nnhs-se-projects/school-store/pull/74) | done |
| 1. Data layer, seed route, migration script | [#75](https://github.com/nnhs-se-projects/school-store/pull/75) | done |
| 2. Auth, roles, layouts and navigation | [#76](https://github.com/nnhs-se-projects/school-store/pull/76) | done |
| 3. Storefront: home, item, cart, checkout, my orders | [#77](https://github.com/nnhs-se-projects/school-store/pull/77) | done |
| 4. Volunteer dashboard: orders, inventory, exports | [#78](https://github.com/nnhs-se-projects/school-store/pull/78) | done |
| 5. Admin: items, pickup times, permissions, email templates | [#79](https://github.com/nnhs-se-projects/school-store/pull/79) | done |
| 6. Pickup-reminder emails | [#80](https://github.com/nnhs-se-projects/school-store/pull/80) | done |
| 7. Deployment and cleanup | [#81](https://github.com/nnhs-se-projects/school-store/pull/81) (prep) | prepared; move not started |

The details for each phase are in [phases.md](phases.md).

## Decisions

| Topic | Decision |
| --- | --- |
| Who does the port | Claude, one phase per PR. Each PR goes into a long-lived `next-port` branch and the teacher reviews it. `next-port` merges into `main` after the move to the new server (phase 7). |
| Stack | Same versions as the journal app: `next` 16.2, `react` 19.2, TypeScript 5, Tailwind 4, `next-auth` 5 beta (Google), the `mongodb` 7 native driver, `zod` 3, `clsx`, `@heroicons/react`, `use-debounce`. Two packages are added: `nodemailer` (email) and `heic2any` (converts iPhone photos in the browser). `tsx` is a dev dependency for running scripts. |
| Database access | The native `mongodb` driver, written in the journal app's style (typed collections, `fetchX()` functions, `toX()` converters). **No Mongoose.** We considered it and chose against it: students would have to learn a second data-access style, and Mongoose documents can't be passed to client components without `.lean()` and conversion. |
| Existing data | Production data is kept. The new schema is cleaner (integer cents, real `Date` pickup times, one pickup window per document). A one-time migration script copies the legacy database into a **new** database (`school-store`) and leaves the legacy one untouched. See [data-model.md](data-model.md). The legacy app only ever ran on the test server, so its data (the `test` database on the test server's Atlas cluster, where `MONGO_URI` names no database) is what "production data" means in these docs. |
| Scope | Same features as today, plus fixes for the known problems listed in [route-map.md](route-map.md#known-problems-fixed-by-the-port): missing auth checks, trusting IDs and prices sent by the browser, non-atomic stock updates, order numbers that can collide, and others. |
| UI | Tailwind throughout. The storefront (home, item, cart, checkout, my orders) keeps the Naperville North branding: navy `#002f55`, orange `#ff4800` and the Huskie mascot. Volunteer and admin pages move under `/dashboard`, laid out like the journal app (sidenav, cards, tables with search and pagination). |
| Tests | No automated tests, to match the lessons. Each phase ends with a manual acceptance checklist in [phases.md](phases.md). |
| Hosting | The new development server (`se-dev`, AWS EC2), at `https://schoolstoredev.nnhsse.org`, set up by the **server-admin** repo. GitHub Actions builds each merge (`.github/workflows/build.yml`) and the server installs it with server-admin's `deploy` script, under pm2 behind nginx. The legacy app is retired. MongoDB Atlas holds `school-store` (the site) and `school-store-dev` (laptops). |
| Item images | They stay in MongoDB, stored as binary rather than base64 text. A route handler serves them with cache headers, so pages stop inlining megabytes of base64. |
| Pickup reminders | A route handler protected by a secret, which cron on the server calls every 5 minutes. The app no longer runs a `setInterval`. |
| Email in development | Email is written to the console unless `EMAIL_MODE=send`, so a development database copied from production never emails real students. |

## How to use these docs

1. [architecture.md](architecture.md): read this first. It covers the target folder
   layout, the conventions, which journal lesson each pattern comes from, and the few
   patterns that go beyond the lessons (roles, email, reminders, images, XLSX).
2. [route-map.md](route-map.md): every Express route, EJS view and browser script, and
   what replaces it, plus the list of known problems the port fixes.
3. [data-model.md](data-model.md): the collections, TypeScript types, indexes, the
   inventory rules, time-zone rules, and the migration script spec.
4. [phases.md](phases.md): the order of work, the tasks and files in each phase, and
   the "done when" checklists.

### Workflow for each phase

1. Branch from `next-port` as `port/phase-N-short-name`.
2. Before writing code, read the relevant guide in `node_modules/next/dist/docs/`
   (as the journal app's `AGENTS.md` says, Next 16 differs from older versions).
3. Build the phase. Port behavior from the matching files in `legacy/`.
4. `npm run lint` and `npm run build` must pass.
5. Work through the phase's acceptance checklist against the **development** Atlas
   database. Run the legacy app side by side when comparing behavior.
6. Open a PR into `next-port` that links the checklist, then update the status table above.

## Open questions for the teacher

- **Where it runs** (decided). The new development server, `se-dev`, at
  `https://schoolstoredev.nnhsse.org`, from GitHub builds. The server work is the
  teacher's and lives in the server-admin repo. The legacy app doesn't need to run
  anymore; the move stops it for good.
- **Google OAuth client** (development done). For the server, add
  `https://schoolstoredev.nnhsse.org/api/auth/callback/google` as a redirect URI, and make
  sure the consent screen is published ("In production"), or students can't sign in.
  Google sign-in doesn't work from a phone to a development Mac, so phone testing waits
  for the server.
- **Site database** (decided). `school-store`, on the same cluster as the legacy `test`
  database.
- **Still to check by hand:** an XLSX export in Excel (Google Sheets and Numbers are
  done), and an item photo uploaded straight from an iPhone (after the move).
- **The development database** (decided). `school-store-dev`, on the same Atlas cluster
  as the legacy `test` database, filled by the migration script. Students work against
  it. Visiting `/seed` replaces its data with placeholders; run the migration again with
  `--force` to bring the real data back.
- **District staff ordering** (decided). Teachers can order: `@naperville203.org` and
  `@stu.naperville203.org` accounts both get the `student` role (`ORDERING_EMAIL_DOMAINS`
  in `roles.ts`), as in the legacy app, but only on an exact domain match.
- **Contact page** (decided). The store's address and email, the store hours and the
  pickup calendar.
- **Pickup windows in development.** The legacy data has none. Phase 3 testing added
  10:30 AM–12:00 PM windows on weekdays from 2026-12-14 to 2027-01-11 to
  `school-store-dev`; the admin page (phase 5) replaces them.
- **Trello stories.** Once the port lands, rewrite the open stories in terms of the new
  architecture (pages, actions, data functions).
