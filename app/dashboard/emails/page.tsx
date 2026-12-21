import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';

export const metadata: Metadata = {
  title: 'Email templates',
};

export default function Page() {
  return (
    <main>
      <h1 className={`${lusitana.className} mb-4 text-xl md:text-2xl`}>
        Email templates
      </h1>
      <p className="text-gray-600">Placeholder: built in phase 5 of the port.</p>
    </main>
  );
}
