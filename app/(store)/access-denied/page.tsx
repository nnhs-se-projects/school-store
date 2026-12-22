import Link from 'next/link';
import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';
import { getCurrentUser } from '@/app/lib/session';
import { signOutAndSwitchAccount } from '@/app/lib/actions/auth';
import { STUDENT_EMAIL_DOMAIN } from '@/app/lib/roles';

export const metadata: Metadata = {
  title: 'Access denied',
};

// requireRole() sends users here when their role is too low for a page.
export default async function Page() {
  const user = await getCurrentUser();

  let explanation = 'Please sign in to continue.';
  if (user?.role === 'visitor') {
    explanation = `Only student accounts (@${STUDENT_EMAIL_DOMAIN}) can order from the store. If you have one, sign in with it instead.`;
  } else if (user?.role === 'student') {
    explanation = 'That page is for school store volunteers and admins.';
  } else if (user?.role === 'volunteer') {
    explanation = 'That page is for school store admins.';
  }

  return (
    <main className="max-w-xl">
      <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>Access denied</h1>
      {user && (
        <p className="mb-2">
          You&apos;re signed in as <strong>{user.email}</strong>.
        </p>
      )}
      <p className="mb-6 text-gray-700">{explanation}</p>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/"
          className="rounded-lg bg-huskie-navy px-4 py-2 text-sm font-medium text-white hover:bg-huskie-blue"
        >
          Back to the store
        </Link>
        {user ? (
          <form action={signOutAndSwitchAccount}>
            <button className="rounded-lg border border-huskie-navy px-4 py-2 text-sm font-medium text-huskie-navy hover:bg-gray-100">
              Sign in with a different account
            </button>
          </form>
        ) : (
          <Link
            href="/login"
            className="rounded-lg border border-huskie-navy px-4 py-2 text-sm font-medium text-huskie-navy hover:bg-gray-100"
          >
            Sign in
          </Link>
        )}
      </div>
    </main>
  );
}
