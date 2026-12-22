import Link from 'next/link';
import { PencilIcon, PlusIcon } from '@heroicons/react/24/outline';

export function CreateItem() {
  return (
    <Link
      href="/dashboard/items/create"
      className="flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
    >
      <span className="hidden md:block">Create Item</span> <PlusIcon className="h-5 md:ml-4" />
    </Link>
  );
}

export function UpdateItem({ id, name }: { id: string; name: string }) {
  return (
    <Link href={`/dashboard/items/${id}/edit`} className="rounded-md border p-2 hover:bg-gray-100" title="Edit">
      <span className="sr-only">Edit {name}</span>
      <PencilIcon className="w-5" />
    </Link>
  );
}
