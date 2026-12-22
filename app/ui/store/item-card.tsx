import Image from 'next/image';
import Link from 'next/link';
import { PhotoIcon } from '@heroicons/react/24/outline';
import { Item } from '@/app/lib/definitions';
import { formatCurrency } from '@/app/lib/utils';

export default function ItemCard({ item }: { item: Item }) {
  const soldOut = item.sizes.every((size) => size.available === 0);
  return (
    <Link
      href={`/items/${item._id}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-square bg-gray-50">
        {item.imageUrl ? (
          <Image
            src={item.imageUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-contain p-2"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-300">
            <PhotoIcon className="w-16" />
          </div>
        )}
        {soldOut && (
          <span className="absolute left-2 top-2 rounded bg-gray-800 px-2 py-1 text-xs font-semibold text-white">
            Out of stock
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1 p-4">
        <h3 className="font-semibold text-huskie-navy group-hover:underline">{item.name}</h3>
        <p className="font-semibold text-huskie-orange">{formatCurrency(item.priceCents)}</p>
        <p className="line-clamp-2 text-sm text-gray-600">{item.description}</p>
      </div>
    </Link>
  );
}
