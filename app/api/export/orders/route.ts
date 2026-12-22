// GET /api/export/orders?status=pending|completed: the orders as an XLSX file.
// The dashboard's "Download XLSX" button is a plain link to this route.
import { requireRole } from '@/app/lib/session';
import { fetchOrdersForExport } from '@/app/lib/data/orders';
import { fetchItems } from '@/app/lib/data/items';
import { ONE_SIZE } from '@/app/lib/definitions';
import { dateToStoreParts, formatTimeRange, storeToday } from '@/app/lib/pickup';
import { createXlsx, XLSX_CONTENT_TYPE, XlsxCell } from '@/app/lib/xlsx';

export async function GET(request: Request) {
  await requireRole('volunteer');
  const status = new URL(request.url).searchParams.get('status') === 'completed' ? 'completed' : 'pending';

  try {
    const [orders, items] = await Promise.all([fetchOrdersForExport(status), fetchItems()]);

    // Sheet 1: one row per order.
    const orderRows: XlsxCell[][] = [
      ['Order Number', 'Name', 'Email', 'Pickup Date', 'Pickup Time', 'Total Price', 'Status', 'Note'],
      ...orders.map((order) => [
        order.orderNumber,
        order.name,
        order.email,
        dateToStoreParts(new Date(order.pickupStart)).ymd,
        formatTimeRange(order.pickupStart, order.pickupEnd),
        order.totalCents / 100,
        order.status,
        order.note,
      ]),
    ];

    // Sheet 2: one column per item size, with how many of it each order has.
    // Items deleted since an order was placed get a column at the end.
    const labels: string[] = [];
    const columnFor = new Map<string, number>();
    const addColumn = (itemId: string, name: string, size: string) => {
      const key = `${itemId}|${size}`;
      if (!columnFor.has(key)) {
        columnFor.set(key, labels.length + 1);
        labels.push(size === ONE_SIZE ? name : `${name} ${size}`);
      }
    };
    for (const item of items) {
      for (const size of item.sizes) addColumn(item._id, item.name, size.name);
    }
    for (const order of orders) {
      for (const line of order.items) addColumn(line.itemId, line.name, line.size);
    }
    const itemRows: XlsxCell[][] = [
      ['Order Number', ...labels],
      ...orders.map((order) => {
        const row: XlsxCell[] = [order.orderNumber, ...labels.map(() => null)];
        for (const line of order.items) {
          const column = columnFor.get(`${line.itemId}|${line.size}`)!;
          row[column] = (Number(row[column]) || 0) + line.quantity;
        }
        return row;
      }),
    ];

    const file = createXlsx([
      { name: 'Orders', rows: orderRows, columnWidths: [14, 24, 34, 12, 22, 12, 11, 40] },
      { name: 'Order Items', rows: itemRows, columnWidths: [14, ...labels.map(() => 20)] },
    ]);
    return new Response(new Uint8Array(file), {
      headers: {
        'Content-Type': XLSX_CONTENT_TYPE,
        'Content-Disposition': `attachment; filename="${status}-orders-${storeToday()}.xlsx"`,
      },
    });
  } catch (error) {
    console.error('Export Error:', error);
    return new Response('Failed to export the orders.', { status: 500 });
  }
}
