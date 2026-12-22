import { ONE_SIZE } from '@/app/lib/definitions';
import { formatCurrency } from '@/app/lib/utils';

type Line = { name: string; size: string; quantity: number; unitPriceCents: number };

// The lines of an order (or a cart) with a total.
export default function OrderItems({ lines, totalCents }: { lines: Line[]; totalCents: number }) {
  return (
    <table className="w-full text-sm">
      <thead className="sr-only">
        <tr>
          <th scope="col">Item</th>
          <th scope="col">Quantity</th>
          <th scope="col">Price</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line) => (
          <tr key={`${line.name}|${line.size}`} className="border-b border-gray-100">
            <td className="py-2">
              {line.name}
              {line.size !== ONE_SIZE && <span className="text-gray-500"> ({line.size})</span>}
            </td>
            <td className="py-2 text-right text-gray-600">× {line.quantity}</td>
            <td className="w-24 py-2 text-right">{formatCurrency(line.unitPriceCents * line.quantity)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" colSpan={2} className="pt-2 text-right font-semibold">
            Total
          </th>
          <td className="pt-2 text-right font-semibold">{formatCurrency(totalCents)}</td>
        </tr>
      </tfoot>
    </table>
  );
}
