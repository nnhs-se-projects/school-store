import Link from 'next/link';
import { Metadata } from 'next';
import AppLogo from '@/app/ui/app-logo';
import { lusitana } from '@/app/ui/fonts';

export const metadata: Metadata = {
  title: 'Log in',
};

export default function LoginPage() {
  return (
    <main className="flex items-center justify-center md:h-screen">
      <div className="relative mx-auto flex w-full max-w-100 flex-col space-y-2.5 p-4 md:-mt-32">
        <div className="flex h-20 w-full items-end rounded-lg bg-huskie-navy p-3 md:h-36">
          <div className="w-32 text-white md:w-36">
            <AppLogo />
          </div>
        </div>
        {/* Phase 2 replaces this with the journal's LoginForm (Google sign-in). */}
        <div className="flex-1 rounded-lg bg-gray-50 px-6 pb-4 pt-8">
          <h1 className={`${lusitana.className} mb-3 text-2xl`}>Log in</h1>
          <p className="text-gray-600">Placeholder: Google sign-in is added in phase 2.</p>
          <Link href="/" className="mt-4 inline-block text-blue-600 underline">
            Back to the store
          </Link>
        </div>
      </div>
    </main>
  );
}
