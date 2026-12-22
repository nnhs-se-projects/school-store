import {
  CalendarDaysIcon,
  ClipboardDocumentListIcon,
  InboxStackIcon,
  ShoppingBagIcon,
} from '@heroicons/react/24/outline';
import { lusitana } from '@/app/ui/fonts';
import { fetchDashboardCounts } from '@/app/lib/data/stats';

const iconMap = {
  pending: ClipboardDocumentListIcon,
  today: CalendarDaysIcon,
  orders: InboxStackIcon,
  sold: ShoppingBagIcon,
};

export default async function CardWrapper() {
  const { pendingOrders, pickupsToday, totalOrders, itemsSold } = await fetchDashboardCounts();

  return (
    <>
      <Card title="Pending Orders" value={pendingOrders} type="pending" />
      <Card title="Pickups Today" value={pickupsToday} type="today" />
      <Card title="Total Orders" value={totalOrders} type="orders" />
      <Card title="Items Picked Up" value={itemsSold} type="sold" />
    </>
  );
}

export function Card({
  title,
  value,
  type,
}: {
  title: string;
  value: number | string;
  type: keyof typeof iconMap;
}) {
  const Icon = iconMap[type];

  return (
    <div className="rounded-xl bg-gray-50 p-2 shadow-xs">
      <div className="flex p-4">
        {Icon ? <Icon className="h-5 w-5 text-gray-700" /> : null}
        <h3 className="ml-2 text-sm font-medium">{title}</h3>
      </div>
      <p
        className={`${lusitana.className}
          truncate rounded-xl bg-white px-4 py-8 text-center text-2xl`}
      >
        {value}
      </p>
    </div>
  );
}
