import { I18nManager } from 'react-native';

/**
 * Best-effort RTL application. On native, changing forced RTL can require
 * a full app restart to fully re-layout; on web, behavior is limited/variable.
 */
export function applyRtl(isRTL) {
  const want = Boolean(isRTL);
  try {
    // Enable RTL support first, then force layout direction.
    // Note: some platforms may still need a full reload for a perfect relayout.
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(want);
  } catch {
    // ignore (older platforms / limited environments)
  }
}
