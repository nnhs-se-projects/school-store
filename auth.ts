import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { authConfig } from './auth.config';
import { getUsersCollection } from '@/app/lib/db';

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [Google],
  callbacks: {
    ...authConfig.callbacks,
    // Runs after Google tells us who the user is. Returning false refuses the
    // sign-in and sends the user back to /login with an error.
    async signIn({ profile }) {
      // Roles come from the email address, so only accept addresses Google
      // has verified.
      if (!profile?.email || !profile.email_verified || !profile.sub) {
        return false;
      }
      try {
        // Create the user's document the first time they sign in, and keep
        // their name and Google id up to date after that.
        const users = await getUsersCollection();
        const now = new Date();
        await users.updateOne(
          { email: profile.email.toLowerCase() },
          {
            $set: {
              googleId: profile.sub,
              name: profile.name ?? profile.email,
              lastSignInAt: now,
            },
            $setOnInsert: { cart: [], createdAt: now },
          },
          { upsert: true },
        );
        return true;
      } catch (error) {
        console.error('Database Error:', error);
        return false;
      }
    },
  },
});
