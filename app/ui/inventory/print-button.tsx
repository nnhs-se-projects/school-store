'use client';

import { PrinterIcon } from '@heroicons/react/24/outline';

export default function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="flex h-10 items-center rounded-lg border px-4 text-sm font-medium hover:bg-gray-100 print:hidden"
    >
      <span className="hidden md:block">Print</span> <PrinterIcon className="h-5 md:ml-4" />
    </button>
  );
}
