import { fetchStoreStats } from '@/app/lib/data/stats';
import SplashModal from '@/app/ui/store/splash-modal';

// The cookie the splash modal sets once it has been closed.
export const SPLASH_COOKIE = 'splash-seen';

export default async function Splash() {
  const stats = await fetchStoreStats();
  return <SplashModal stats={stats} cookieName={SPLASH_COOKIE} />;
}
