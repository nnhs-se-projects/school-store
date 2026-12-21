import Image from 'next/image';
import Link from 'next/link';
import { lusitana } from '@/app/ui/fonts';

// Phase 2 shows each link only to the roles that can use it, and replaces
// "Log in" with a sign-out button for signed-in users.
const links = [
  { name: 'Home', href: '/' },
  { name: 'Cart', href: '/cart' },
  { name: 'My orders', href: '/orders' },
  { name: 'Contact', href: '/contact' },
  { name: 'Manage store', href: '/dashboard' },
  { name: 'Log in', href: '/login' },
];

export default function Header() {
  return (
    <header className="bg-huskie-navy text-white">
      <nav className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 md:flex-row md:items-center md:justify-between">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/img/Mascot.png"
            width={899}
            height={719}
            alt=""
            className="h-10 w-auto"
          />
          <span className={`${lusitana.className} text-xl font-bold md:text-2xl`}>
            Naperville North School Store
          </span>
        </Link>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="hover:text-huskie-orange">
                {link.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
