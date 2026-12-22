import { Metadata } from 'next';
import { lusitana } from '@/app/ui/fonts';

export const metadata: Metadata = {
  title: 'Meet the team',
};

// The people who built the store (from the legacy team page).
const students = [
  'Andrey Kopal',
  'Benjamin Pozzi',
  'James Carsello',
  'Jason Squires',
  'KeYi Wang',
  'Kieran Neill',
  'Owen Hoag',
];
const teachers = ['Mr. Geoffrey Schmit', 'Mr. Matthew Callaghan'];

export default function Page() {
  return (
    <main className="flex flex-col gap-6">
      <h1 className={`${lusitana.className} text-2xl text-huskie-navy md:text-3xl`}>
        Meet the school store team
      </h1>
      <div className="grid gap-8 sm:grid-cols-2">
        <section>
          <h2 className="mb-2 border-b-2 border-huskie-navy font-semibold">Students</h2>
          <ul className="list-[square] pl-5">
            {students.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="mb-2 border-b-2 border-huskie-navy font-semibold">Teachers</h2>
          <ul className="list-[square] pl-5">
            {teachers.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
