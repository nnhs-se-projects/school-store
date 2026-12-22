'use client';

import { useState } from 'react';
import { PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { ItemSize, ONE_SIZE } from '@/app/lib/definitions';

type Row = { key: number; name: string; stock: string };

// "Comes in sizes" off: one stock number (the item's one size is ONE_SIZE).
// On: rows of size name + stock, sent as the form fields sizeName and sizeStock.
export default function SizesEditor({ sizes, errors }: { sizes?: ItemSize[]; errors?: string[] }) {
  const startsSized = !!sizes && !(sizes.length === 1 && sizes[0].name === ONE_SIZE);
  const [sized, setSized] = useState(startsSized);
  const [stock, setStock] = useState(String(!startsSized && sizes ? sizes[0].stock : 0));
  const [rows, setRows] = useState<Row[]>(
    startsSized ? sizes.map((s, i) => ({ key: i, name: s.name, stock: String(s.stock) })) : [{ key: 0, name: '', stock: '0' }],
  );
  const [nextKey, setNextKey] = useState(rows.length);

  const update = (key: number, change: Partial<Row>) =>
    setRows(rows.map((row) => (row.key === key ? { ...row, ...change } : row)));

  return (
    <fieldset className="mb-4" aria-describedby="sizes-error">
      <legend className="mb-2 block text-sm font-medium">Sizes and stock</legend>
      <label className="mb-3 flex items-center gap-2 text-sm">
        <input type="checkbox" name="sized" checked={sized} onChange={(event) => setSized(event.target.checked)} />
        Comes in sizes (or colors)
      </label>

      {!sized ? (
        <div>
          <label htmlFor="stock" className="mb-1 block text-sm">
            In stock
          </label>
          <input
            id="stock"
            name="stock"
            type="number"
            min={0}
            step={1}
            value={stock}
            onChange={(event) => setStock(event.target.value)}
            className="block w-32 rounded-md border border-gray-200 py-2 pl-3 text-sm"
          />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {rows.map((row, i) => (
            <div key={row.key} className="flex items-center gap-2">
              <label htmlFor={`size-name-${row.key}`} className="sr-only">
                Size {i + 1} name
              </label>
              <input
                id={`size-name-${row.key}`}
                name="sizeName"
                placeholder="e.g. Medium"
                value={row.name}
                onChange={(event) => update(row.key, { name: event.target.value })}
                className="block w-48 rounded-md border border-gray-200 py-2 pl-3 text-sm"
              />
              <label htmlFor={`size-stock-${row.key}`} className="sr-only">
                Size {i + 1} in stock
              </label>
              <input
                id={`size-stock-${row.key}`}
                name="sizeStock"
                type="number"
                min={0}
                step={1}
                value={row.stock}
                onChange={(event) => update(row.key, { stock: event.target.value })}
                className="block w-24 rounded-md border border-gray-200 py-2 pl-3 text-sm"
              />
              <button
                type="button"
                onClick={() => setRows(rows.filter((r) => r.key !== row.key))}
                disabled={rows.length === 1}
                className="rounded-md border p-2 hover:bg-gray-100 disabled:opacity-30"
              >
                <span className="sr-only">Remove size {i + 1}</span>
                <XMarkIcon className="w-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              setRows([...rows, { key: nextKey, name: '', stock: '0' }]);
              setNextKey(nextKey + 1);
            }}
            className="flex w-fit items-center gap-1 rounded-md border px-3 py-1 text-sm hover:bg-gray-100"
          >
            <PlusIcon className="w-4" /> Add a size
          </button>
        </div>
      )}
      <div id="sizes-error" aria-live="polite" aria-atomic="true">
        {errors?.map((error) => (
          <p className="mt-2 text-sm text-red-500" key={error}>
            {error}
          </p>
        ))}
      </div>
    </fieldset>
  );
}
