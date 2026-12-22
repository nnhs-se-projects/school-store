'use client';

import {
  HomeIcon,
  ClipboardDocumentListIcon,
  ArchiveBoxIcon,
  TagIcon,
  CalendarDaysIcon,
  UserGroupIcon,
  EnvelopeIcon,
} from '@heroicons/react/24/outline';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';
import { hasRole, Role } from '@/app/lib/roles';

// Map of links to display in the side navigation. Each link shows only to
// users with at least `minRole`; the pages themselves call requireRole().
const links: { name: string; href: string; icon: typeof HomeIcon; minRole: Role }[] = [
  { name: 'Home', href: '/dashboard', icon: HomeIcon, minRole: 'volunteer' },
  { name: 'Orders', href: '/dashboard/orders', icon: ClipboardDocumentListIcon, minRole: 'volunteer' },
  { name: 'Inventory', href: '/dashboard/inventory', icon: ArchiveBoxIcon, minRole: 'volunteer' },
  { name: 'Items', href: '/dashboard/items', icon: TagIcon, minRole: 'admin' },
  { name: 'Pickup times', href: '/dashboard/pickup-times', icon: CalendarDaysIcon, minRole: 'admin' },
  { name: 'Permissions', href: '/dashboard/permissions', icon: UserGroupIcon, minRole: 'admin' },
  { name: 'Emails', href: '/dashboard/emails', icon: EnvelopeIcon, minRole: 'admin' },
];

export default function NavLinks({ role }: { role: Role }) {
  const pathname = usePathname();
  return (
    <>
      {links.filter((link) => hasRole(role, link.minRole)).map((link) => {
        const LinkIcon = link.icon;
        return (
          <Link
            key={link.name}
            href={link.href}
            className={clsx(
              'flex h-[48px] grow items-center justify-center gap-2 rounded-md bg-gray-50 p-3 text-sm font-medium hover:bg-sky-100 hover:text-blue-600 md:flex-none md:justify-start md:p-2 md:px-3',
              {
                'bg-sky-100 text-blue-600': pathname === link.href,
              },
            )}
          >
            <LinkIcon className="w-6" />
            <p className="hidden md:block">{link.name}</p>
          </Link>
        );
      })}
    </>
  );
}
