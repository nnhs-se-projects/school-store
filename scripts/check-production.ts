// Check the app's settings and database before (and after) starting it on the
// server. It prints no secrets, sends no email and changes no data. On a server,
// run it in the running version's folder:
//
//   cd /srv/apps/school-store/current
//   npx tsx scripts/check-production.ts
//   npx tsx scripts/check-production.ts --skip-email   (don't log in to Gmail)
//
// It exits with code 1 if something needs fixing.
import { loadEnv } from './load-env';

const problems: string[] = [];
const warnings: string[] = [];
const ok = (message: string) => console.log(`  ok    ${message}`);

async function main() {
  const envFile = loadEnv();
  console.log(`Settings from ${envFile}\n`);

  // 1. Settings
  console.log('Settings');
  const required = ['MONGODB_URI', 'AUTH_SECRET', 'AUTH_GOOGLE_ID', 'AUTH_GOOGLE_SECRET', 'EMAIL_USER', 'EMAIL_PASSWORD', 'CRON_SECRET'];
  const onServer = envFile === '.env.production.local';
  const emailMode = process.env.EMAIL_MODE ?? '(not set)';
  for (const key of required) {
    if (process.env[key]) ok(`${key} is set`);
    // On a laptop that only prints emails, there's no need for the Gmail password.
    else if (key === 'EMAIL_PASSWORD' && !onServer && emailMode !== 'send') warnings.push('EMAIL_PASSWORD is not set (fine while EMAIL_MODE is log).');
    else problems.push(`${key} is not set.`);
  }
  if ((process.env.AUTH_SECRET ?? '').length < 32) problems.push('AUTH_SECRET is too short: generate one with `openssl rand -base64 32`.');
  if ((process.env.CRON_SECRET ?? '').length < 24) problems.push('CRON_SECRET is too short: generate one with `openssl rand -hex 24`.');
  if (onServer && process.env.AUTH_TRUST_HOST !== 'true') {
    problems.push('AUTH_TRUST_HOST=true is needed behind nginx, or Google sign-in fails.');
  }
  if (onServer && !/^https:\/\/[^/]+$/.test(process.env.AUTH_URL ?? '')) {
    // The app listens on 127.0.0.1 behind nginx; without AUTH_URL, Google sends
    // students back to "localhost".
    problems.push('AUTH_URL must be the site\'s address, e.g. AUTH_URL=https://schoolstoredev.nnhsse.org (no trailing slash).');
  } else if (onServer) {
    ok(`AUTH_URL is ${process.env.AUTH_URL}`);
  }
  if (onServer && emailMode !== 'send') {
    warnings.push(`EMAIL_MODE is ${emailMode}, so emails are only printed. Set EMAIL_MODE=send to send them.`);
  } else {
    ok(`EMAIL_MODE is ${emailMode}`);
  }

  // 2. Database
  console.log('\nDatabase');
  if (process.env.MONGODB_URI) {
    const { default: client } = await import('@/app/lib/mongodb');
    try {
      await client.connect();
      const db = client.db();
      const name = db.databaseName;
      ok(`connected; the app uses the database "${name}"`);
      if (name === 'test') problems.push('MONGODB_URI names no database (or "test", the legacy one). Add the new database name, e.g. .../school-store?retryWrites=true');
      if (onServer && name.endsWith('-dev')) warnings.push(`"${name}" looks like the development database.`);

      const count = (collection: string, filter = {}) => db.collection(collection).countDocuments(filter);
      const [items, orders, pending, users, admins, volunteers, templates] = await Promise.all([
        count('items'),
        count('orders'),
        count('orders', { status: 'pending' }),
        count('users'),
        count('staff', { role: 'admin' }),
        count('staff', { role: 'volunteer' }),
        count('emailTemplates'),
      ]);
      const counter = await db.collection<{ _id: string; seq: number }>('counters').findOne({ _id: 'orderNumber' });
      ok(`${items} items, ${orders} orders (${pending} pending), ${users} users, ${admins} admins, ${volunteers} volunteers, ${templates}/4 email templates`);
      if (admins === 0) problems.push('There are no admins, so nobody can open the admin pages. Rerun the migration with --admin <email>, or add one in Atlas.');
      if (!counter) warnings.push('There is no order-number counter yet; the first order will start at 1.');
      else ok(`next order number: ${counter.seq + 1}`);
      const orderIndexes = (await db.collection('orders').indexes()).map((index) => index.name);
      if (!orderIndexes.includes('orderNumber_1')) problems.push('The orders indexes are missing. The migration script creates them.');
      else ok('indexes are in place');
    } catch (error) {
      problems.push(`Could not use the database: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      await client.close();
    }
  }

  // 3. Email
  console.log('\nEmail');
  if (process.argv.includes('--skip-email')) {
    console.log('  skipped (--skip-email)');
  } else if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
    const { default: nodemailer } = await import('nodemailer');
    try {
      // Logs in to Gmail without sending anything.
      await nodemailer
        .createTransport({ service: 'gmail', auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD } })
        .verify();
      ok(`Gmail accepts the login for ${process.env.EMAIL_USER}`);
    } catch (error) {
      problems.push(`Gmail refused the login for ${process.env.EMAIL_USER}: ${error instanceof Error ? error.message : String(error)}. EMAIL_PASSWORD must be a 16-character app password.`);
    }
  }

  // 4. Things this script can't check
  console.log('\nCheck by hand');
  console.log(`  -     the Google OAuth client lists ${process.env.AUTH_URL || 'https://<site address>'}/api/auth/callback/google as a redirect URI`);
  console.log('  -     the OAuth consent screen is published ("In production"), or only its test users can sign in');

  console.log('');
  for (const warning of warnings) console.log(`WARNING  ${warning}`);
  for (const problem of problems) console.log(`PROBLEM  ${problem}`);
  if (problems.length === 0) console.log(warnings.length ? 'No problems, but see the warnings.' : 'All checks passed.');
  process.exit(problems.length > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
