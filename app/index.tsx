import { Redirect } from 'expo-router';

import { useOnboardingStore } from '@/features/onboarding';

/** Punto de entrada: decide si mostrar onboarding (primera vez) o la app. */
export default function Index() {
  const completed = useOnboardingStore((s) => s.completed);
  return <Redirect href={completed ? '/explore' : '/onboarding'} />;
}
