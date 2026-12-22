// Who is signed in, and what they are allowed to do.
// Every protected page and every server action calls requireRole(). Hiding a
// link is not security: actions can be called without the UI.
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { fetchRoleForEmail } from '@/app/lib/data/staff';
import { hasRole, ORDERING_EMAIL_DOMAINS, Role } from '@/app/lib/roles';

export type CurrentUser = {
  email: string;
  name: string;
  role: Exclude<Role, 'guest'>;
};

// The signed-in user and their role, or null when nobody is signed in.
// The role is looked up on every request (not stored in the session cookie),
// so a change on the permissions page takes effect right away. cache() makes
// the lookup happen once per request however many components ask.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase();
  if (!email) {
    return null;
  }

  const staffRole = await fetchRoleForEmail(email);
  const domain = email.slice(email.lastIndexOf('@') + 1);
  const role = staffRole ?? (ORDERING_EMAIL_DOMAINS.includes(domain) ? 'student' : 'visitor');
  return { email, name: session?.user?.name ?? email, role };
});

// Call at the top of a protected page or action. Returns the user, or
// redirects: to /login when nobody is signed in, and to /access-denied when the
// user's role is too low.
export async function requireRole(minRole: Role): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  if (!hasRole(user.role, minRole)) {
    redirect('/access-denied');
  }
  return user;
}
