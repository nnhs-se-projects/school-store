import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';

export const metadata: Metadata = {
  title: 'Access denied',
};

export default function Page() {
  return (
    <main>
      <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>
        Access denied
      </h1>
      <p className="text-gray-600">Placeholder: built in phase 2 of the port.</p>
    </main>
  );
}
