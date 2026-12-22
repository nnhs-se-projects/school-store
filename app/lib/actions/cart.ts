'use server';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getUsersCollection, toObjectId } from '@/app/lib/db';
import { fetchItemById } from '@/app/lib/data/items';
import { fetchCart } from '@/app/lib/data/cart';
import { requireRole } from '@/app/lib/session';
import { MAX_PER_CART_LINE as MAX_PER_LINE } from '@/app/lib/definitions';

export type AddToCartState = {
  errors?: {
    size?: string[];
    quantity?: string[];
  };
  message?: string | null;
  added?: boolean;
};

const AddToCart = z.object({
  size: z.string({ invalid_type_error: 'Choose a size.' }).min(1, 'Choose a size.'),
  quantity: z.coerce
    .number()
    .int()
    .min(1, 'Choose a quantity.')
    .max(MAX_PER_LINE, `You can add at most ${MAX_PER_LINE}.`),
});

export async function addToCart(
  itemId: string,
  prevState: AddToCartState,
  formData: FormData,
): Promise<AddToCartState> {
  // 1. Authorize
  const user = await requireRole('student');

  // 2. Validate
  const validatedFields = AddToCart.safeParse({
    size: formData.get('size'),
    quantity: formData.get('quantity'),
  });
  if (!validatedFields.success) {
    return {
      errors: validatedFields.error.flatten().fieldErrors,
      message: 'Could not add to your cart.',
    };
  }
  const { size, quantity } = validatedFields.data;
  const _id = toObjectId(itemId);
  if (!_id) {
    return { message: 'That item no longer exists.' };
  }

  // 3. Write
  try {
    // Check availability on the server: the page may be out of date.
    const [item, cart] = await Promise.all([fetchItemById(itemId), fetchCart(user.email)]);
    const itemSize = item?.sizes.find((s) => s.name === size);
    if (!item || !itemSize) {
      return { message: 'That item or size is no longer available.' };
    }
    const inCart = cart.find((line) => line.itemId === itemId && line.size === size)?.quantity ?? 0;
    const canAdd = Math.min(itemSize.available, MAX_PER_LINE) - inCart;
    if (quantity > canAdd) {
      return {
        message:
          canAdd > 0
            ? `You can add ${canAdd} more.`
            : inCart > 0
              ? 'Your cart already has as many as you can order.'
              : 'That size is out of stock.',
      };
    }

    // Add to the matching cart line, or start a new one.
    const users = await getUsersCollection();
    const updated = await users.updateOne(
      { email: user.email, cart: { $elemMatch: { itemId: _id, size } } },
      { $inc: { 'cart.$.quantity': quantity } },
    );
    if (updated.matchedCount === 0) {
      await users.updateOne(
        { email: user.email },
        { $push: { cart: { itemId: _id, size, quantity } } },
      );
    }
  } catch (error) {
    console.error('Database Error:', error);
    return { message: 'Database Error: Failed to add to your cart.' };
  }

  // 4. Refresh
  revalidatePath('/cart');
  revalidatePath(`/items/${itemId}`);
  return { added: true, message: `Added ${quantity} to your cart.` };
}

export async function updateCartQuantity(itemId: string, size: string, formData: FormData) {
  const user = await requireRole('student');

  const quantity = z.coerce.number().int().min(1).max(MAX_PER_LINE).safeParse(formData.get('quantity'));
  const _id = toObjectId(itemId);
  if (!quantity.success || !_id) {
    console.error(`Invalid cart update: ${itemId} ${size}`);
    return;
  }

  try {
    // Never allow more than are available.
    const item = await fetchItemById(itemId);
    const available = item?.sizes.find((s) => s.name === size)?.available ?? 0;
    if (quantity.data > available) {
      return;
    }
    const users = await getUsersCollection();
    await users.updateOne(
      { email: user.email, cart: { $elemMatch: { itemId: _id, size } } },
      { $set: { 'cart.$.quantity': quantity.data } },
    );
  } catch (error) {
    console.error('Database Error:', error);
    return;
  }

  revalidatePath('/cart');
}

export async function removeFromCart(itemId: string, size: string) {
  const user = await requireRole('student');

  const _id = toObjectId(itemId);
  if (!_id) {
    console.error(`Invalid cart item id: ${itemId}`);
    return;
  }

  try {
    const users = await getUsersCollection();
    await users.updateOne({ email: user.email }, { $pull: { cart: { itemId: _id, size } } });
  } catch (error) {
    console.error('Database Error:', error);
    return;
  }

  revalidatePath('/cart');
}
