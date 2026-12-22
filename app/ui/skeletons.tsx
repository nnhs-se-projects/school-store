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
