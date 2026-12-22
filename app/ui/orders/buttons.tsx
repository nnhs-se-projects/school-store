import { ArrowDownTrayIcon, CheckIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { checkOffOrder, deleteOrder } from '@/app/lib/actions/orders';
import { Order } from '@/app/lib/definitions';
import ConfirmButton from '@/app/ui/confirm-button';

const iconButtonClass = 'rounded-md border p-2 hover:bg-gray-100';

export function CheckOffOrder({ order }: { order: Order }) {
  const checkOffOrderWithId = checkOffOrder.bind(null, order._id);
  return (
    <form action={checkOffOrderWithId}>
      <ConfirmButton
        message={`Check off order #${order.orderNumber}? Its items will be taken out of stock.`}
        className={`${iconButtonClass} text-green-700`}
        title="Check off (picked up)"
      >
        <span className="sr-only">Check off order #{order.orderNumber}</span>
        <CheckIcon className="w-5" />
      </ConfirmButton>
    </form>
  );
}

export function DeleteOrder({ order }: { order: Order }) {
  const deleteOrderWithId = deleteOrder.bind(null, order._id);
  const pending = order.status === 'pending';
  return (
    <form action={deleteOrderWithId}>
      <ConfirmButton
        message={
          pending
            ? `Cancel order #${order.orderNumber}? ${order.name} will be emailed that it was cancelled.`
            : `Remove order #${order.orderNumber} from the order history?`
        }
        className={`${iconButtonClass} text-red-700`}
        title={pending ? 'Cancel order' : 'Remove from history'}
      >
        <span className="sr-only">
          {pending ? 'Cancel' : 'Remove'} order #{order.orderNumber}
        </span>
        {pending ? <XMarkIcon className="w-5" /> : <TrashIcon className="w-5" />}
      </ConfirmButton>
    </form>
  );
}

// A download link styled like the journal's buttons. It's a plain <a>, not a
// <Link>, because it downloads a file instead of showing a page.
export function DownloadXlsx({ href }: { href: string }) {
  return (
    <a
      href={href}
      className="flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 print:hidden"
    >
      <span className="hidden md:block">Download XLSX</span> <ArrowDownTrayIcon className="h-5 md:ml-4" />
    </a>
  );
}
