import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-huskie-navy text-sm text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 md:flex-row md:justify-between">
        <div>
          <p>
            <strong>Address:</strong> 899 N Mill St, Naperville, IL 60563
          </p>
          <p>
            <strong>Email:</strong> napervillenorthschoolstore@gmail.com
          </p>
        </div>
        <div className="md:text-right">
          <Link href="/team" className="underline hover:text-huskie-orange">
            Meet the school store team!
          </Link>
          <p>&copy; {new Date().getFullYear()} Naperville North Huskie Store</p>
        </div>
      </div>
    </footer>
  );
}
