// GET /api/items/[id]/image: an item's photo, served from MongoDB.
// Pages link to it as /api/items/<id>/image?v=<updatedAt>. Replacing the photo
// changes the URL, so browsers may cache each version forever.
import { getItemsCollection, toObjectId } from '@/app/lib/db';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const _id = toObjectId(id);
  if (!_id) {
    return new Response('Not found', { status: 404 });
  }

  try {
    const items = await getItemsCollection();
    const item = await items.findOne({ _id }, { projection: { image: 1 } });
    if (!item?.image) {
      return new Response('Not found', { status: 404 });
    }
    return new Response(new Uint8Array(item.image.data.buffer), {
      headers: {
        'Content-Type': item.image.contentType,
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (error) {
    console.error('Database Error:', error);
    return new Response('Failed to fetch the image.', { status: 500 });
  }
}
