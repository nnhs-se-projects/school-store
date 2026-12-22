import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { ArrowLeftIcon, PhotoIcon } from '@heroicons/react/24/outline';
import { lusitana } from '@/app/ui/fonts';
import { fetchItemById } from '@/app/lib/data/items';
import { fetchCart } from '@/app/lib/data/cart';
import { getCurrentUser } from '@/app/lib/session';
import { hasRole } from '@/app/lib/roles';
import { ONE_SIZE } from '@/app/lib/definitions';
import { formatCurrency } from '@/app/lib/utils';
import AddToCartForm from '@/app/ui/store/add-to-cart-form';

export async function generateMetadata(props: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await props.params;
  const item = await fetchItemById(id);
  return { title: item?.name ?? 'Item not found' };
}

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const id = params.id;
  const [item, user] = await Promise.all([fetchItemById(id), getCurrentUser()]);

  if (!item) {
    notFound();
  }

  const canOrder = hasRole(user?.role ?? 'guest', 'student');
  const inCart: Record<string, number> = {};
  if (user && canOrder) {
    for (const line of await fetchCart(user.email)) {
      if (line.itemId === item._id) inCart[line.size] = line.quantity;
    }
  }
  const sized = !(item.sizes.length === 1 && item.sizes[0].name === ONE_SIZE);

  return (
    <main>
      <Link href="/#items" className="mb-6 inline-flex items-center gap-1 text-sm text-huskie-navy hover:underline">
        <ArrowLeftIcon className="w-4" /> Back to the store
      </Link>
      <div className="grid gap-8 md:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
          {item.imageUrl ? (
            <Image
              src={item.imageUrl}
              alt={item.name}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-contain p-4"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-gray-300">
              <PhotoIcon className="w-24" />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-4">
          <h1 className={`${lusitana.className} text-3xl text-huskie-navy`}>{item.name}</h1>
          <p className="text-2xl font-semibold text-huskie-orange">{formatCurrency(item.priceCents)}</p>
          {item.description && <p className="text-gray-700">{item.description}</p>}
          {sized && (
            <p className="text-sm text-gray-600">
              Sizes: {item.sizes.map((s) => `${s.name}${s.available === 0 ? ' (out of stock)' : ''}`).join(', ')}
            </p>
          )}
          {canOrder ? (
            <AddToCartForm itemId={item._id} sizes={item.sizes} inCart={inCart} />
          ) : user ? (
            <p className="rounded-lg bg-gray-50 p-4 text-sm">
              You&apos;re signed in as {user.email}. Only district accounts (@stu.naperville203.org
              or @naperville203.org) can order.
            </p>
          ) : (
            <p className="rounded-lg bg-gray-50 p-4 text-sm">
              <Link href={`/login?callbackUrl=/items/${item._id}`} className="font-semibold text-huskie-navy underline">
                Sign in
              </Link>{' '}
              with your district Google account to order.
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
