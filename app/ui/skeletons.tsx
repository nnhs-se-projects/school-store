// Loading placeholders
const shimmer =
  'before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_2s_infinite] before:bg-linear-to-r before:from-transparent before:via-white/60 before:to-transparent';

export function ItemCardSkeleton() {
  return (
    <div className={`${shimmer} relative overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm`}>
      <div className="aspect-square bg-gray-100" />
      <div className="space-y-2 p-4">
        <div className="h-5 w-2/3 rounded-md bg-gray-100" />
        <div className="h-4 w-1/4 rounded-md bg-gray-100" />
        <div className="h-4 w-full rounded-md bg-gray-100" />
      </div>
    </div>
  );
}

export function ItemGridSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => (
        <ItemCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className={`${shimmer} relative overflow-hidden rounded-xl bg-gray-100 p-2 shadow-xs`}>
      <div className="flex p-4">
        <div className="h-5 w-5 rounded-md bg-gray-200" />
        <div className="ml-2 h-6 w-16 rounded-md bg-gray-200 text-sm font-medium" />
      </div>
      <div className="flex items-center justify-center truncate rounded-xl bg-white px-4 py-8">
        <div className="h-7 w-20 rounded-md bg-gray-200" />
      </div>
    </div>
  );
}

export function CardsSkeleton() {
  return (
    <>
      <CardSkeleton />
      <CardSkeleton />
      <CardSkeleton />
      <CardSkeleton />
    </>
  );
}

function RowSkeleton() {
  return (
    <div className="flex flex-row items-center justify-between border-b border-gray-100 py-4">
      <div className="min-w-0">
        <div className="h-5 w-40 rounded-md bg-gray-200" />
        <div className="mt-2 h-4 w-56 rounded-md bg-gray-200" />
      </div>
      <div className="h-5 w-16 rounded-md bg-gray-200" />
    </div>
  );
}

export function UpcomingPickupsSkeleton() {
  return (
    <div className={`${shimmer} relative flex w-full flex-col overflow-hidden`}>
      <div className="mb-4 h-8 w-44 rounded-md bg-gray-100" />
      <div className="rounded-xl bg-gray-100 p-4">
        <div className="bg-white px-6">
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </div>
      </div>
    </div>
  );
}

export function OrdersTableSkeleton() {
  return (
    <div className={`${shimmer} relative mt-6 overflow-hidden rounded-lg bg-gray-50 p-2`}>
      <div className="bg-white px-6">
        {Array.from({ length: 6 }, (_, i) => (
          <RowSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

export default function DashboardSkeleton() {
  return (
    <>
      <div className={`${shimmer} relative mb-4 h-8 w-36 overflow-hidden rounded-md bg-gray-100`} />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <CardsSkeleton />
      </div>
      <div className="mt-6">
        <UpcomingPickupsSkeleton />
      </div>
    </>
  );
}
