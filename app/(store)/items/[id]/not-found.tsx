import Link from 'next/link';
import { FaceFrownIcon } from '@heroicons/react/24/outline';

export default function NotFound() {
  return (
    <main className="flex flex-col items-center justify-center gap-2 py-16">
      <FaceFrownIcon className="w-10 text-gray-400" />
      <h2 className="text-xl font-semibold">Item Not Found</h2>
      <p>That item isn&apos;t in the store, or it has been removed.</p>
      <Link href="/" className="mt-4 rounded-md bg-huskie-orange px-4 py-2 text-sm text-white hover:bg-huskie-orange-light">
        Back to the store
      </Link>
    </main>
  );
}
