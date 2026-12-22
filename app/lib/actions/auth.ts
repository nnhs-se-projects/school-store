'use server';

import { signIn, signOut } from '@/auth';

export async function authenticate(formData: FormData) {
  const redirectTo = (formData.get('redirectTo') as string) || '/';
  // signIn with an OAuth provider redirects the browser to Google's consent
  // screen; the thrown redirect is expected and must not be caught.
  await signIn('google', { redirectTo });
}

// Sign out, then go to the login page, e.g. to switch to a student account.
export async function signOutAndSwitchAccount() {
  await signOut({ redirectTo: '/login' });
}
