import Image from 'next/image';
import { lusitana } from '@/app/ui/fonts';

export default function AppLogo() {
  return (
    <div
      className={`${lusitana.className} flex flex-row items-center gap-2 leading-none text-white`}
    >
      <Image
        src="/img/Mascot.png"
        width={899}
        height={719}
        alt=""
        className="h-12 w-auto"
      />
      <p className="text-[44px]">Store</p>
    </div>
  );
}
