'use client';

import { lusitana } from '@/app/ui/fonts';
import { ArrowRightIcon, ExclamationCircleIcon } from '@heroicons/react/20/solid';
import { Button } from './button';
import { authenticate } from '@/app/lib/actions/auth';
import { useSearchParams } from 'next/navigation';

export default function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/';
  // NextAuth sends the user back here with ?error=... when sign-in fails.
  const failed = searchParams.has('error');

  return (
    <form action={authenticate} className="space-y-3">
      <div className="flex-1 rounded-lg bg-gray-50 px-6 pb-4 pt-8">
        <h1 className={`${lusitana.className} mb-3 text-2xl`}>
          Please log in to continue.
        </h1>
        <p className="mb-4 text-sm text-gray-500">
          Sign in with your district Google account (@stu.naperville203.org or
          @naperville203.org) to place orders. Volunteers and admins: use the account the
          store has on file.
        </p>
        <input type="hidden" name="redirectTo" value={callbackUrl} />
        <Button className="mt-4 w-full">
          Sign in with Google{' '}
          <ArrowRightIcon className="ml-auto h-5 w-5 text-gray-50" />
        </Button>
        <div className="flex h-8 items-end space-x-1" aria-live="polite" aria-atomic="true">
          {failed && (
            <>
              <ExclamationCircleIcon className="h-5 w-5 text-red-500" />
              <p className="text-sm text-red-500">Sign-in didn&apos;t work. Please try again.</p>
            </>
          )}
        </div>
      </div>
    </form>
  );
}
