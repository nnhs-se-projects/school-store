import Image from 'next/image';
import Link from 'next/link';
import { PhotoIcon } from '@heroicons/react/24/outline';
import { CartLine, ONE_SIZE } from '@/app/lib/definitions';
import { removeFromCart } from '@/app/lib/actions/cart';
import { formatCurrency } from '@/app/lib/utils';
import CartQuantity from '@/app/ui/cart/cart-quantity';

function problemText(line: CartLine) {
  if (line.problem === 'removed') return 'This item is no longer sold. Remove it to check out.';
  if (line.problem === 'reduced') {
    return line.available === 0
      ? 'This is now out of stock. Remove it to check out.'
      : `Only ${line.available} left. Lower the quantity to check out.`;
  }
  return null;
}

export default function CartTable({ lines }: { lines: CartLine[] }) {
  return (
    <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
      {lines.map((line) => {
        const removeWithIds = removeFromCart.bind(null, line.itemId, line.size);
        const problem = problemText(line);
        return (
          <li key={`${line.itemId}|${line.size}`} className="flex flex-wrap items-center gap-4 p-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-gray-50">
              {line.imageUrl ? (
                <Image src={line.imageUrl} alt="" fill sizes="64px" className="object-contain" />
              ) : (
                <PhotoIcon className="m-4 w-8 text-gray-300" />
              )}
            </div>
            <div className="min-w-40 grow">
              {line.problem === 'removed' ? (
                <p className="font-semibold text-gray-500">Item no longer available</p>
              ) : (
                <Link href={`/items/${line.itemId}`} className="font-semibold text-huskie-navy hover:underline">
                  {line.name}
                </Link>
              )}
              {line.size !== ONE_SIZE && <p className="text-sm text-gray-600">Size: {line.size}</p>}
              {problem && <p className="mt-1 text-sm font-medium text-red-600">{problem}</p>}
            </div>
            {line.problem !== 'removed' && (
              <>
                <CartQuantity itemId={line.itemId} size={line.size} quantity={line.quantity} available={line.available} />
                <p className="w-20 text-right font-semibold">
                  {formatCurrency(line.priceCents * line.quantity)}
                </p>
              </>
            )}
            <form action={removeWithIds}>
              <button className="text-sm text-gray-600 underline hover:text-red-600">Remove</button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}
