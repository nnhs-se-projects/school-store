// Reads for store items.
import { ObjectId } from 'mongodb';
import { getItemsCollection, ItemDocument, toObjectId } from '@/app/lib/db';
import { Item } from '@/app/lib/definitions';
import {
  fetchReservedQuantities,
  ReservedQuantities,
  reservationKey,
} from '@/app/lib/data/orders';

// Item queries never load the image bytes, only the image's metadata. Its
// updatedAt goes into the image URL, so a replaced image gets a new URL.
export type ItemWithoutImageBytes = Omit<ItemDocument, 'image'> & {
  image?: Omit<NonNullable<ItemDocument['image']>, 'data'>;
};
export const WITHOUT_IMAGE_BYTES = { 'image.data': 0 };

export function imageUrlFor(doc: ItemWithoutImageBytes): string | null {
  return doc.image
    ? `/api/items/${doc._id.toString()}/image?v=${doc.image.updatedAt.getTime()}`
    : null;
}

// Convert a stored document into the serializable `Item` shape the UI expects.
// `reserved` holds the units in pending orders, so each size can say how many
// are still available.
function toItem(doc: ItemWithoutImageBytes, reserved: ReservedQuantities): Item {
  const id = doc._id.toString();
  return {
    _id: id,
    name: doc.name,
    description: doc.description,
    priceCents: doc.priceCents,
    sizes: doc.sizes.map((size) => {
      const reservedForSize = reserved[reservationKey(id, size.name)] ?? 0;
      return {
        name: size.name,
        stock: size.stock,
        reserved: reservedForSize,
        available: Math.max(0, size.stock - reservedForSize),
      };
    }),
    imageUrl: imageUrlFor(doc),
  };
}

// Every item, in the order they were created (as the legacy home page listed them).
export async function fetchItems(): Promise<Item[]> {
  try {
    const collection = await getItemsCollection();
    const [docs, reserved] = await Promise.all([
      collection
        .find({})
        .project<ItemWithoutImageBytes>(WITHOUT_IMAGE_BYTES)
        .sort({ _id: 1 })
        .toArray(),
      fetchReservedQuantities(),
    ]);
    return docs.map((doc) => toItem(doc, reserved));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch items.');
  }
}

// One item, or null if the id is malformed or no item has it.
export async function fetchItemById(id: string): Promise<Item | null> {
  const _id = toObjectId(id);
  if (!_id) return null;

  try {
    const collection = await getItemsCollection();
    const [doc, reserved] = await Promise.all([
      collection.find({ _id }).project<ItemWithoutImageBytes>(WITHOUT_IMAGE_BYTES).next(),
      fetchReservedQuantities([_id]),
    ]);
    return doc ? toItem(doc, reserved) : null;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the item.');
  }
}

// The items with these ids (missing ids are left out), for the cart.
export async function fetchItemsByIds(ids: ObjectId[]): Promise<Item[]> {
  try {
    const collection = await getItemsCollection();
    const [docs, reserved] = await Promise.all([
      collection
        .find({ _id: { $in: ids } })
        .project<ItemWithoutImageBytes>(WITHOUT_IMAGE_BYTES)
        .toArray(),
      fetchReservedQuantities(ids),
    ]);
    return docs.map((doc) => toItem(doc, reserved));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch items.');
  }
}
