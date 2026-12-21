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

// Map of links to display in the side navigation.
// Phase 2 tags each link with the minimum role that can see it.
const links = [
  { name: 'Home', href: '/dashboard', icon: HomeIcon },
  { name: 'Orders', href: '/dashboard/orders', icon: ClipboardDocumentListIcon },
  { name: 'Inventory', href: '/dashboard/inventory', icon: ArchiveBoxIcon },
  { name: 'Items', href: '/dashboard/items', icon: TagIcon },
  { name: 'Pickup times', href: '/dashboard/pickup-times', icon: CalendarDaysIcon },
  { name: 'Permissions', href: '/dashboard/permissions', icon: UserGroupIcon },
  { name: 'Emails', href: '/dashboard/emails', icon: EnvelopeIcon },
];

export default function NavLinks() {
  const pathname = usePathname();
  return (
    <>
      {links.map((link) => {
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
