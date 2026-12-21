import Header from '@/app/ui/store/header';
import Footer from '@/app/ui/store/footer';

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="mx-auto w-full max-w-6xl grow px-4 py-8">{children}</div>
      <Footer />
    </div>
  );
}
