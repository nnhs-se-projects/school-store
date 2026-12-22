import type { NextAuthConfig } from 'next-auth';

// Pages that need a signed-in user. proxy.ts sends signed-out visitors to the
// login page first. This is only a quick check on the session cookie: each page
// and action still checks the user's role with requireRole() in app/lib/session.ts.
const SIGNED_IN_PATHS = ['/dashboard', '/cart', '/orders'];

export const authConfig = {
  pages: {
    signIn: '/login',
    error: '/login',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const needsSignIn = SIGNED_IN_PATHS.some(
        (path) => nextUrl.pathname === path || nextUrl.pathname.startsWith(`${path}/`),
      );
      if (needsSignIn) {
        return isLoggedIn; // false redirects to /login?callbackUrl=...
      }
      // The storefront is public, and signed-in students shop on it.
      return true;
    },
  },
  providers: [], // Add providers with an empty array for now
} satisfies NextAuthConfig;
