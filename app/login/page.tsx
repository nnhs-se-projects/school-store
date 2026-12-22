import { Suspense } from 'react';
import { Metadata } from 'next';
import AppLogo from '@/app/ui/app-logo';
import LoginForm from '@/app/ui/login-form';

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
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
