'use server';

import { z } from 'zod';
import { Binary, ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getItemsCollection, getUsersCollection, ItemDocument, toObjectId } from '@/app/lib/db';
import { fetchReservedQuantities, reservationKey } from '@/app/lib/data/orders';
import { ONE_SIZE } from '@/app/lib/definitions';
import { requireRole } from '@/app/lib/session';

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export type ItemState = {
  errors?: {
    name?: string[];
    description?: string[];
    price?: string[];
    sizes?: string[];
    image?: string[];
  };
  message?: string | null;
};

const ItemFields = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(100, 'Keep the name under 100 characters.'),
  description: z.string().trim().max(1000, 'Keep the description under 1000 characters.'),
  price: z.coerce
    .number({ invalid_type_error: 'Enter a price, like 12.50.' })
    .min(0, 'The price can’t be negative.')
    .max(1000, 'The price must be under $1000.'),
});

const Stock = z.coerce.number().int().min(0);

type Sizes = ItemDocument['sizes'];

// The item's sizes from the form. With "Comes in sizes" off, the item has one
// size named ONE_SIZE; otherwise there are rows of sizeName + sizeStock.
function readSizes(formData: FormData): { sizes: Sizes } | { error: string } {
  if (formData.get('sized') !== 'on') {
    const stock = Stock.safeParse(formData.get('stock'));
    if (!stock.success) return { error: 'Enter how many are in stock (0 or more).' };
    return { sizes: [{ name: ONE_SIZE, stock: stock.data }] };
  }

  const names = formData.getAll('sizeName').map((value) => String(value).trim());
  const stocks = formData.getAll('sizeStock');
  if (names.length === 0) return { error: 'Add at least one size.' };

  const sizes: Sizes = [];
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    const stock = Stock.safeParse(stocks[i]);
    if (!name) return { error: 'Every size needs a name.' };
    if (name === ONE_SIZE) return { error: `"${ONE_SIZE}" is reserved for items without sizes.` };
    if (sizes.some((size) => size.name.toLowerCase() === name.toLowerCase())) {
      return { error: `There are two sizes named "${name}".` };
    }
    if (!stock.success) return { error: `Enter how many "${name}" are in stock (0 or more).` };
    sizes.push({ name, stock: stock.data });
  }
  return { sizes };
}

// The photo from the form, if one was chosen. The browser has already
// converted it to a JPEG of at most 1200 px; this checks it anyway.
function readImage(formData: FormData): { image: File | null } | { error: string } {
  const value = formData.get('image');
  if (!(value instanceof File) || value.size === 0) return { image: null };
  if (!IMAGE_TYPES.includes(value.type)) return { error: 'The photo must be a JPEG, PNG or WebP image.' };
  if (value.size > MAX_IMAGE_BYTES) return { error: 'The photo must be 2 MB or smaller.' };
  return { image: value };
}

async function toStoredImage(file: File): Promise<NonNullable<ItemDocument['image']>> {
  return {
    data: new Binary(Buffer.from(await file.arrayBuffer())),
    contentType: file.type,
    updatedAt: new Date(),
  };
}

// Validate everything; on failure return the State the form shows.
function validate(formData: FormData) {
  const fields = ItemFields.safeParse({
    name: formData.get('name'),
    description: formData.get('description') ?? '',
    price: formData.get('price'),
  });
  const sizes = readSizes(formData);
  const image = readImage(formData);
  if (!fields.success || 'error' in sizes || 'error' in image) {
    const state: ItemState = {
      errors: {
        ...(fields.success ? {} : fields.error.flatten().fieldErrors),
        ...('error' in sizes ? { sizes: [sizes.error] } : {}),
        ...('error' in image ? { image: [image.error] } : {}),
      },
      message: 'Please fix the highlighted fields.',
    };
    return { ok: false as const, state };
  }
  return {
    ok: true as const,
    item: {
      name: fields.data.name,
      description: fields.data.description,
      priceCents: Math.round(fields.data.price * 100),
      sizes: sizes.sizes,
    },
    image: image.image,
  };
}

export async function createItem(prevState: ItemState, formData: FormData): Promise<ItemState> {
  // 1. Authorize
  await requireRole('admin');

  // 2. Validate
  const result = validate(formData);
  if (!result.ok) return result.state;

  // 3. Write
  try {
    const now = new Date();
    const items = await getItemsCollection();
    await items.insertOne({
      _id: new ObjectId(),
      ...result.item,
      ...(result.image ? { image: await toStoredImage(result.image) } : {}),
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to create the item.' };
  }

  // 4. Refresh (the storefront shows items too)
  revalidatePath('/', 'layout');
  // 5. Navigate
  redirect('/dashboard/items');
}

export async function updateItem(id: string, prevState: ItemState, formData: FormData): Promise<ItemState> {
  await requireRole('admin');

  const result = validate(formData);
  if (!result.ok) return result.state;
  const _id = toObjectId(id);
  if (!_id) return { message: 'That item no longer exists.' };

  try {
    // A size that pending orders contain can't be renamed or removed: those
    // orders would lose track of it, and check-off couldn't take it out of stock.
    const reserved = await fetchReservedQuantities([_id]);
    const items = await getItemsCollection();
    const current = await items.findOne({ _id }, { projection: { sizes: 1 } });
    if (!current) return { message: 'That item no longer exists.' };
    const stillNeeded = current.sizes
      .filter((size) => (reserved[reservationKey(id, size.name)] ?? 0) > 0)
      .filter((size) => !result.item.sizes.some((s) => s.name === size.name));
    if (stillNeeded.length > 0) {
      const names = stillNeeded.map((size) => (size.name === ONE_SIZE ? 'the one size' : `"${size.name}"`)).join(', ');
      return {
        errors: { sizes: [`Pending orders include ${names}, so it can’t be renamed or removed until they’re picked up or cancelled.`] },
        message: 'Please fix the highlighted fields.',
      };
    }

    await items.updateOne(
      { _id },
      {
        $set: {
          ...result.item,
          ...(result.image ? { image: await toStoredImage(result.image) } : {}),
          updatedAt: new Date(),
        },
      },
    );
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to update the item.' };
  }

  revalidatePath('/', 'layout');
  redirect('/dashboard/items');
}

export type DeleteItemState = { message?: string | null };

// useActionState passes the previous state and the form data; deleting doesn't need them.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function deleteItem(id: string, prevState: DeleteItemState, formData: FormData): Promise<DeleteItemState> {
  await requireRole('admin');

  const _id = toObjectId(id);
  if (!_id) return { message: 'That item no longer exists.' };

  try {
    // Items in pending orders stay until those orders are picked up or cancelled.
    const reserved = await fetchReservedQuantities([_id]);
    if (Object.values(reserved).some((quantity) => quantity > 0)) {
      return { message: 'This item is in pending orders, so it can’t be deleted yet.' };
    }
    const items = await getItemsCollection();
    await items.deleteOne({ _id });
    // Take it out of everyone's cart too.
    const users = await getUsersCollection();
    await users.updateMany({ 'cart.itemId': _id }, { $pull: { cart: { itemId: _id } } });
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to delete the item.' };
  }

  revalidatePath('/', 'layout');
  return { message: null };
}
