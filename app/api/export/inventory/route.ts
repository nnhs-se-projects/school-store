// GET /api/export/inventory: stock for every item size as an XLSX file.
import { requireRole } from '@/app/lib/session';
import { fetchItems } from '@/app/lib/data/items';
import { ONE_SIZE } from '@/app/lib/definitions';
import { storeToday } from '@/app/lib/pickup';
import { createXlsx, XLSX_CONTENT_TYPE, XlsxCell } from '@/app/lib/xlsx';

export async function GET() {
  await requireRole('volunteer');

  try {
    const items = await fetchItems();
    const rows: XlsxCell[][] = [
      ['Item', 'Size', 'Price', 'In Stock', 'In Pending Orders', 'Available'],
      ...items.flatMap((item) =>
        item.sizes.map((size) => [
          item.name,
          size.name === ONE_SIZE ? '' : size.name,
          item.priceCents / 100,
          size.stock,
          size.reserved,
          size.available,
        ]),
      ),
    ];
    const file = createXlsx([
      { name: 'Inventory', rows, columnWidths: [34, 14, 10, 10, 18, 10] },
    ]);
    return new Response(new Uint8Array(file), {
      headers: {
        'Content-Type': XLSX_CONTENT_TYPE,
        'Content-Disposition': `attachment; filename="inventory-${storeToday()}.xlsx"`,
      },
    });
  } catch (error) {
    console.error('Export Error:', error);
    return new Response('Failed to export the inventory.', { status: 500 });
  }
}
