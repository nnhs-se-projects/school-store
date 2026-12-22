// Reads for the signed-in user's cart.
import { getUsersCollection } from '@/app/lib/db';
import { CartLine } from '@/app/lib/definitions';
import { fetchItemsByIds } from '@/app/lib/data/items';

// The user's cart with each item's current name, price and availability.
// Lines whose item changed get a `problem`; the cart page shows them and
// checkout refuses until they're fixed. Reading the cart never changes it.
export async function fetchCart(email: string): Promise<CartLine[]> {
  try {
    const users = await getUsersCollection();
    const user = await users.findOne({ email }, { projection: { cart: 1 } });
    const cart = user?.cart ?? [];
    if (cart.length === 0) return [];

    const items = await fetchItemsByIds(cart.map((line) => line.itemId));
    return cart.map((line) => {
      const item = items.find((i) => i._id === line.itemId.toString());
      const size = item?.sizes.find((s) => s.name === line.size);
      const available = size?.available ?? 0;
      let problem: CartLine['problem'] = null;
      if (!item || !size) problem = 'removed';
      else if (line.quantity > available) problem = 'reduced';
      return {
        itemId: line.itemId.toString(),
        size: line.size,
        quantity: line.quantity,
        name: item?.name ?? '',
        priceCents: item?.priceCents ?? 0,
        imageUrl: item?.imageUrl ?? null,
        available,
        problem,
      };
    });
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch your cart.');
  }
}
