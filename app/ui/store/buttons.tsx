import clsx from 'clsx';

// The storefront's buttons use the brand orange; app/ui/button.tsx is the
// journal's blue button, used on the dashboard.
export const storeButtonClass =
  'inline-flex h-10 items-center justify-center rounded-lg bg-huskie-orange px-4 text-sm font-semibold text-white transition-colors hover:bg-huskie-orange-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-huskie-orange disabled:cursor-not-allowed disabled:bg-gray-300 aria-disabled:cursor-not-allowed aria-disabled:bg-gray-300';

export const storeSecondaryButtonClass =
  'inline-flex h-10 items-center justify-center rounded-lg border border-huskie-navy px-4 text-sm font-semibold text-huskie-navy transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-huskie-navy disabled:cursor-not-allowed disabled:opacity-50';

export function StoreButton({
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} className={clsx(storeButtonClass, className)}>
      {children}
    </button>
  );
}
