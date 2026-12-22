import Header from '@/app/ui/store/header';
import Footer from '@/app/ui/store/footer';
import { getCurrentUser } from '@/app/lib/session';

export default async function Layout({ children }: { children: React.ReactNode }) {
  // The layout only reads the user to choose which links to show. Layouts
  // don't re-render on every navigation, so the pages check access themselves.
  const user = await getCurrentUser();
  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} />
      <div className="mx-auto w-full max-w-6xl grow px-4 py-8">{children}</div>
      <Footer />
    </div>
  );
}
