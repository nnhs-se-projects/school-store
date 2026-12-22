import SideNav from '@/app/ui/dashboard/sidenav';
import { getCurrentUser } from '@/app/lib/session';

export default async function Layout({ children }: { children: React.ReactNode }) {
  // The layout only reads the role to choose which links to show. Layouts
  // don't re-render on every navigation, so each dashboard page calls
  // requireRole() itself.
  const user = await getCurrentUser();
  return (
    // print: classes let the whole page print, without the side navigation.
    <div className="flex h-screen flex-col md:flex-row md:overflow-hidden print:block print:h-auto">
      <div className="w-full flex-none md:w-64 print:hidden">
        <SideNav role={user?.role ?? 'guest'} />
      </div>
      <div className="grow p-6 md:overflow-y-auto md:p-12 print:overflow-visible print:p-0">{children}</div>
    </div>
  );
}
