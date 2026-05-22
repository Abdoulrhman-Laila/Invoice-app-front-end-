import React from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '../i18n/I18nProvider';
import { useAuth } from '../features/auth/AuthProvider';

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { t, language, changeLanguage } = useI18n();
  const { logout } = useAuth();
  const [loggingOut, setLoggingOut] = React.useState(false);

  const onLogout = React.useCallback(async () => {
    if (loggingOut) return;

    const run = async () => {
      setLoggingOut(true);
      try {
        await logout();
      } catch (e) {
        Alert.alert(t('common.error'), e?.message ?? t('auth.err.unknown'));
      } finally {
        setLoggingOut(false);
      }
    };

    // Alerts are unreliable on web; confirm via browser dialog when possible.
    if (Platform.OS === 'web') {
      const ok = typeof globalThis?.confirm === 'function' ? globalThis.confirm(t('auth.logoutMsg')) : true;
      if (ok) await run();
      return;
    }

    Alert.alert(t('auth.logoutTitle'), t('auth.logoutMsg'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('auth.logoutBtn'), style: 'destructive', onPress: run },
    ]);
  }, [loggingOut, logout, t]);

  const onPick = React.useCallback(
    async (nextLang) => {
      try {
        await changeLanguage(nextLang);
        if (nextLang === 'ar') {
          Alert.alert(t('common.ok'), t('settings.changedAr'));
        } else {
          Alert.alert(t('common.ok'), t('settings.changedEn'));
        }
      } catch (e) {
        Alert.alert(t('common.error'), e?.message ?? t('settings.updateError'));
      }
    },
    [changeLanguage, t],
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
      <Text style={styles.title}>{t('settings.title')}</Text>
      <Text style={styles.subtitle}>{t('settings.subtitle')}</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t('settings.langTitle')}</Text>
        <View style={styles.row}>
          <Pressable
            onPress={() => onPick('ar')}
            style={({ pressed }) => [
              styles.langBtn,
              language === 'ar' && styles.langBtnActive,
              pressed && { opacity: 0.9 },
            ]}
          >
            <Text style={[styles.langText, language === 'ar' && styles.langTextActive]}>
              {t('settings.langAr')}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onPick('en')}
            style={({ pressed }) => [
              styles.langBtn,
              language === 'en' && styles.langBtnActive,
              pressed && { opacity: 0.9 },
            ]}
          >
            <Text style={[styles.langText, language === 'en' && styles.langTextActive]}>
              {t('settings.langEn')}
            </Text>
          </Pressable>
        </View>
        <Text style={styles.hint}>{t('settings.hint')}</Text>
      </View>

      <View style={styles.spacer} />

      <Pressable
        onPress={onLogout}
        disabled={loggingOut}
        style={({ pressed }) => [
          styles.dangerBtn,
          loggingOut && { opacity: 0.6 },
          pressed && !loggingOut && { opacity: 0.9 },
        ]}
      >
        <Text style={styles.dangerText}>
          {loggingOut ? t('common.loading') : t('auth.logoutBtn')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    backgroundColor: '#0B1220',
  },
  title: { color: 'white', fontSize: 22, fontWeight: '700' },
  subtitle: { color: 'rgba(255,255,255,0.75)', marginTop: 8, marginBottom: 12 },
  spacer: { height: 12 },
  card: {
    backgroundColor: '#121B2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    padding: 14,
  },
  cardTitle: { color: 'white', fontSize: 14, fontWeight: '800', marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10 },
  langBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 10,
    backgroundColor: 'rgba(0,0,0,0.10)',
  },
  langBtnActive: {
    borderColor: 'rgba(147, 197, 253, 0.55)',
    backgroundColor: 'rgba(29, 78, 216, 0.20)',
  },
  langText: { color: 'rgba(255,255,255,0.85)', textAlign: 'center', fontWeight: '800' },
  langTextActive: { color: 'white' },
  hint: { marginTop: 10, color: 'rgba(255,255,255,0.60)', fontSize: 12, lineHeight: 16 },
  dangerBtn: {
    borderWidth: 1,
    borderColor: 'rgba(248,113,113,0.35)',
    backgroundColor: 'rgba(248,113,113,0.10)',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  dangerText: { color: '#FCA5A5', fontWeight: '900' },
});
