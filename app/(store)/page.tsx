import Link from 'next/link';
import { lusitana } from '@/app/ui/fonts';

export default function Page() {
  return (
    <main>
      <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>
        Naperville North School Store
      </h1>
      <p className="text-gray-600">Placeholder: built in phase 3 of the port.</p>
      <ul className="mt-4 list-disc pl-6">
        <li>
          <Link href="/items/example" className="text-blue-600 underline">
            Example item page
          </Link>
        </li>
        <li>
          <Link href="/access-denied" className="text-blue-600 underline">
            Access denied page
          </Link>
        </li>
      </ul>
    </main>
  );
}
