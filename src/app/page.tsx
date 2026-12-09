import { LandingPage } from '@/frontend/components/LandingPage';
import { ModernLandingPage } from '@/frontend/components/ModernLandingPage';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const useNewLanding =
    process.env.NEXT_PUBLIC_USE_NEW_LANDING !== 'false' &&
    process.env.NEXT_PUBLIC_LUFFY_LANDING !== 'true';

  return useNewLanding ? <ModernLandingPage /> : <LandingPage />;
}
