'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { CurrencyDollarIcon, TagIcon } from '@heroicons/react/24/outline';
import { Button } from '@/app/ui/button';
import { createItem, ItemState, updateItem } from '@/app/lib/actions/items';
import { Item } from '@/app/lib/definitions';
import SizesEditor from '@/app/ui/items/sizes-editor';
import ImagePicker from '@/app/ui/items/image-picker';

// The create and edit pages share this form. Pass `item` to edit it.
export default function ItemForm({ item }: { item?: Item }) {
  const initialState: ItemState = { message: null, errors: {} };
  const action = item ? updateItem.bind(null, item._id) : createItem;
  const [state, formAction, isPending] = useActionState(action, initialState);
  // Controlled fields keep what was typed if the server refuses the form.
  const [name, setName] = useState(item?.name ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [price, setPrice] = useState(item ? (item.priceCents / 100).toFixed(2) : '');
  const [image, setImage] = useState<File | null>(null);

  return (
    <form
      action={(formData) => {
        // The photo lives in state (it was converted in the browser), so add it here.
        if (image) formData.set('image', image);
        formAction(formData);
      }}
    >
      <div className="rounded-md bg-gray-50 p-4 md:p-6">
        <div className="mb-4">
          <label htmlFor="name" className="mb-2 block text-sm font-medium">
            Name
          </label>
          <div className="relative">
            <input
              id="name"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Huskie T-Shirt"
              aria-describedby="name-error"
              className="peer block w-full rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 placeholder:text-gray-500"
            />
            <TagIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
          </div>
          <div id="name-error" aria-live="polite" aria-atomic="true">
            {state.errors?.name?.map((error) => (
              <p className="mt-2 text-sm text-red-500" key={error}>
                {error}
              </p>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <label htmlFor="price" className="mb-2 block text-sm font-medium">
            Price (dollars)
          </label>
          <div className="relative">
            <input
              id="price"
              name="price"
              type="number"
              step="0.01"
              min="0"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              placeholder="12.50"
              aria-describedby="price-error"
              className="peer block w-48 rounded-md border border-gray-200 py-2 pl-10 text-sm outline-2 placeholder:text-gray-500"
            />
            <CurrencyDollarIcon className="pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-500 peer-focus:text-gray-900" />
          </div>
          <div id="price-error" aria-live="polite" aria-atomic="true">
            {state.errors?.price?.map((error) => (
              <p className="mt-2 text-sm text-red-500" key={error}>
                {error}
              </p>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <label htmlFor="description" className="mb-2 block text-sm font-medium">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            aria-describedby="description-error"
            className="block w-full rounded-md border border-gray-200 p-2 text-sm"
          />
          <div id="description-error" aria-live="polite" aria-atomic="true">
            {state.errors?.description?.map((error) => (
              <p className="mt-2 text-sm text-red-500" key={error}>
                {error}
              </p>
            ))}
          </div>
        </div>

        <SizesEditor sizes={item?.sizes} errors={state.errors?.sizes} />
        <ImagePicker currentUrl={item?.imageUrl ?? null} onChange={setImage} errors={state.errors?.image} />

        <div aria-live="polite" aria-atomic="true">
          {state.message && <p className="mt-2 text-sm text-red-500">{state.message}</p>}
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-4">
        <Link
          href="/dashboard/items"
          className="flex h-10 items-center rounded-lg bg-gray-100 px-4 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-200"
        >
          Cancel
        </Link>
        <Button type="submit" disabled={isPending} aria-disabled={isPending}>
          {isPending ? 'Saving…' : item ? 'Save Item' : 'Create Item'}
        </Button>
      </div>
    </form>
  );
}
