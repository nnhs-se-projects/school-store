import { fetchItems } from '@/app/lib/data/items';
import ItemCard from '@/app/ui/store/item-card';

export default async function ItemGrid() {
  const items = await fetchItems();
  if (items.length === 0) {
    return <p className="text-gray-600">There&apos;s nothing in the store right now. Check back soon!</p>;
  }
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <ItemCard key={item._id} item={item} />
      ))}
    </div>
  );
}
