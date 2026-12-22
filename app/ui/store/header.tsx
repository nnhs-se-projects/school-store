import Image from 'next/image';
import Link from 'next/link';
import { lusitana } from '@/app/ui/fonts';
import { signOut } from '@/auth';
import { CurrentUser } from '@/app/lib/session';
import { hasRole, Role } from '@/app/lib/roles';

// Each link shows only to users with at least `minRole`. Hiding a link is
// not security: the pages themselves call requireRole().
const links: { name: string; href: string; minRole: Role }[] = [
  { name: 'Home', href: '/', minRole: 'guest' },
  { name: 'Cart', href: '/cart', minRole: 'student' },
  { name: 'My orders', href: '/orders', minRole: 'student' },
  { name: 'Contact', href: '/contact', minRole: 'guest' },
  { name: 'Manage store', href: '/dashboard', minRole: 'volunteer' },
];

function NavItems({ user }: { user: CurrentUser | null }) {
  return (
    <>
      {links
        .filter((link) => hasRole(user?.role ?? 'guest', link.minRole))
        .map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="hover:text-huskie-orange">
              {link.name}
            </Link>
          </li>
        ))}
      <li>
        {user ? (
          <form
            action={async () => {
              'use server';
              await signOut({ redirectTo: '/' });
            }}
          >
            <button className="font-semibold hover:text-huskie-orange" title={user.email}>
              Sign out
            </button>
          </form>
        ) : (
          <Link href="/login" className="hover:text-huskie-orange">
            Sign in
          </Link>
        )}
      </li>
    </>
  );
}

export default function Header({ user }: { user: CurrentUser | null }) {
  return (
    <header className="bg-huskie-navy text-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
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
        <ul className="hidden items-center gap-x-5 text-sm font-semibold md:flex">
          <NavItems user={user} />
        </ul>
        {/* On small screens the links fold into a menu, with no JavaScript needed. */}
        <details className="w-full md:hidden">
          <summary className="cursor-pointer text-sm font-semibold">Menu</summary>
          <ul className="mt-2 flex flex-col gap-2 text-sm font-semibold">
            <NavItems user={user} />
          </ul>
        </details>
      </nav>
    </header>
  );
}
