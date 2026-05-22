import React from 'react';
import { ActivityIndicator, I18nManager, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { getSettings, setSettings } from '../features/settings/settingsRepo';
import { applyRtl } from '../utils/rtl';
import { STRINGS } from './strings';

const I18nContext = React.createContext(null);

function pickEntry(lang, key) {
  const table = STRINGS[lang] ?? STRINGS.ar;
  return table[key] ?? STRINGS.en[key] ?? key;
}

export function I18nProvider({ children }) {
  const [ready, setReady] = React.useState(false);
  const [language, setLanguage] = React.useState('ar');

  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const s = await getSettings();
        if (!alive) return;
        setLanguage(s.language);
        applyRtl(s.isRTL);
      } finally {
        if (alive) setReady(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const t = React.useCallback(
    (key, ...args) => {
      const entry = pickEntry(language, key);
      if (typeof entry === 'function') return entry(...args);
      return entry;
    },
    [language],
  );

  const changeLanguage = React.useCallback(async (nextLang) => {
    const lang = nextLang === 'en' ? 'en' : 'ar';
    const isRTL = lang === 'ar';
    await setSettings({ language: lang, isRTL });
    applyRtl(isRTL);
    setLanguage(lang);
  }, []);

  const value = React.useMemo(
    () => ({ language, t, changeLanguage, isRTL: I18nManager.isRTL }),
    [changeLanguage, language, t],
  );

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: '#0B1220',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator color="#93C5FD" />
        <StatusBar style="light" />
      </View>
    );
  }

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = React.useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
