'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { lusitana } from '@/app/ui/fonts';
import { StoreStats } from '@/app/lib/definitions';

// The welcome popup on a browser's first visit. Closing it sets a cookie, so
// the home page doesn't show it again.
export default function SplashModal({ stats, cookieName }: { stats: StoreStats; cookieName: string }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  function remember() {
    document.cookie = `${cookieName}=1; max-age=${60 * 60 * 24 * 365}; path=/; samesite=lax`;
  }

  return (
    <dialog
      ref={dialog}
      onClose={remember}
      onClick={(event) => {
        // A click on the dimmed backdrop (outside the content) closes it.
        if (event.target === dialog.current) dialog.current?.close();
      }}
      aria-labelledby="splash-title"
      className="m-auto max-w-lg rounded-xl p-0 backdrop:bg-black/50"
    >
      <div className="flex flex-col items-center gap-4 p-8 text-center">
        <Image src="/img/Mascot.png" width={899} height={719} alt="" className="h-20 w-auto" />
        <h1 id="splash-title" className={`${lusitana.className} text-2xl text-huskie-navy md:text-3xl`}>
          Welcome to the School Store
        </h1>
        <p>
          Discover a variety of school supplies, apparel, and accessories to help you succeed
          and show your school spirit!
        </p>
        <p className="font-semibold text-huskie-orange">
          {stats.totalOrders} orders placed • {stats.totalItems} items sold
        </p>
        <form method="dialog">
          <button className="rounded-lg bg-huskie-orange px-6 py-2 font-semibold text-white hover:bg-huskie-orange-light">
            Start shopping
          </button>
        </form>
      </div>
    </dialog>
  );
}
