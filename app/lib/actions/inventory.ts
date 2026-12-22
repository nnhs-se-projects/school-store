'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getItemsCollection, toObjectId } from '@/app/lib/db';
import { requireRole } from '@/app/lib/session';

// Add or remove one unit of an item size: the inventory page's + and - buttons.
export async function adjustStock(itemId: string, size: string, delta: number) {
  await requireRole('volunteer');

  const validDelta = z.union([z.literal(1), z.literal(-1)]).safeParse(delta);
  const _id = toObjectId(itemId);
  if (!validDelta.success || !_id) {
    console.error(`Invalid stock change: ${itemId} ${size} ${delta}`);
    return;
  }

  try {
    const items = await getItemsCollection();
    // $inc changes the number in one step on the database, so quick clicks
    // (or two volunteers at once) can't overwrite each other. Removing only
    // matches when there is at least one in stock, so stock never goes below 0.
    const filter =
      validDelta.data > 0
        ? { _id, 'sizes.name': size }
        : { _id, sizes: { $elemMatch: { name: size, stock: { $gte: 1 } } } };
    await items.updateOne(filter, { $inc: { 'sizes.$.stock': validDelta.data } });
  } catch (error) {
    console.error('Database Error:', error);
    return;
  }

  // Stock shows on the storefront too, so refresh every page.
  revalidatePath('/', 'layout');
}
