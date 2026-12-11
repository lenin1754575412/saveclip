import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useShareIntentContext } from 'expo-share-intent';

import { getTikTokIncomingUrl, TIKTOK_LINK_INVALID_MESSAGE } from '@/core/security/incomingLink';
import { showToast } from '@/shared/components';

/** Recibe enlaces compartidos desde Android y los abre en el navegador oficial de TikTok. */
export function useIncomingLink() {
  const router = useRouter();
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntentContext();

  useEffect(() => {
    if (!hasShareIntent) return;

    const url = getTikTokIncomingUrl(shareIntent.webUrl ?? shareIntent.text);
    if (url) {
      router.push({ pathname: '/browser/[platform]', params: { platform: 'tiktok', url } });
    } else {
      showToast(TIKTOK_LINK_INVALID_MESSAGE, 'error');
    }
    resetShareIntent(true);
  }, [hasShareIntent, resetShareIntent, router, shareIntent.text, shareIntent.webUrl]);
}
