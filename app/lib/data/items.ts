// Reads for store items.
import { getItemsCollection, ItemDocument, toObjectId } from '@/app/lib/db';
import { Item } from '@/app/lib/definitions';

// Item queries never load the image bytes, only the image's metadata. Its
// updatedAt goes into the image URL, so a replaced image gets a new URL.
type ItemWithoutImageBytes = Omit<ItemDocument, 'image'> & {
  image?: Omit<NonNullable<ItemDocument['image']>, 'data'>;
};
const WITHOUT_IMAGE_BYTES = { 'image.data': 0 };

// Convert a stored document into the serializable `Item` shape the UI expects.
function toItem(doc: ItemWithoutImageBytes): Item {
  return {
    _id: doc._id.toString(),
    name: doc.name,
    description: doc.description,
    priceCents: doc.priceCents,
    sizes: doc.sizes.map((size) => ({ name: size.name, stock: size.stock })),
    imageUrl: doc.image
      ? `/api/items/${doc._id.toString()}/image?v=${doc.image.updatedAt.getTime()}`
      : null,
  };
}

// Every item, in the order they were created (as the legacy home page listed them).
export async function fetchItems(): Promise<Item[]> {
  try {
    const collection = await getItemsCollection();
    const docs = await collection
      .find({})
      .project<ItemWithoutImageBytes>(WITHOUT_IMAGE_BYTES)
      .sort({ _id: 1 })
      .toArray();
    return docs.map(toItem);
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
    const doc = await collection
      .find({ _id })
      .project<ItemWithoutImageBytes>(WITHOUT_IMAGE_BYTES)
      .next();
    return doc ? toItem(doc) : null;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the item.');
  }
}
