import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useI18n } from '../i18n/I18nProvider';
import { useAuth } from '../features/auth/AuthProvider';

function PrimaryButton({ title, onPress, disabled }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        disabled ? styles.btnDisabled : styles.btnPrimary,
        pressed && !disabled && { opacity: 0.9 },
      ]}
    >
      <Text style={styles.btnText}>{title}</Text>
    </Pressable>
  );
}

export function LoginScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { login } = useAuth();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  const onSubmit = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      await login({ email, password });
    } catch (e) {
      const code = String(e?.message || 'unknown');
      const key = `auth.err.${code}`;
      const translated = t(key);
      const msg = translated === key ? t('auth.err.unknown') : translated;
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [email, login, password, t]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 18 }]}>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons name="lock-closed-outline" size={28} color="white" />
        </View>
        <Text style={styles.title}>{t('auth.loginTitle')}</Text>
        <Text style={styles.subtitle}>{t('auth.loginSubtitle')}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>{t('auth.email')}</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder={t('auth.emailPh')}
          placeholderTextColor="rgba(255,255,255,0.45)"
          keyboardType="email-address"
          autoCapitalize="none"
          style={styles.input}
        />

        <Text style={[styles.label, { marginTop: 12 }]}>{t('auth.password')}</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder={t('auth.passwordPh')}
          placeholderTextColor="rgba(255,255,255,0.45)"
          secureTextEntry
          style={styles.input}
        />

        <PrimaryButton
          title={loading ? t('common.loading') : t('auth.loginBtn')}
          onPress={onSubmit}
          disabled={loading}
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Pressable
          onPress={() => navigation.navigate('Register')}
          style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.85 }]}
        >
          <Text style={styles.linkText}>{t('auth.noAccount')}</Text>
          <Text style={styles.linkTextStrong}>{t('auth.registerLink')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16, backgroundColor: '#0B1220' },
  hero: { alignItems: 'center', marginBottom: 14 },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121B2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    marginBottom: 12,
  },
  title: { color: 'white', fontSize: 26, fontWeight: '800', textAlign: 'center' },
  subtitle: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
  },
  card: {
    backgroundColor: '#121B2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    padding: 14,
  },
  label: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '800' },
  input: {
    marginTop: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(0,0,0,0.10)',
    paddingHorizontal: 12,
    paddingVertical: 12,
    color: 'white',
  },
  btn: {
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  btnPrimary: { backgroundColor: '#1D4ED8', borderColor: 'rgba(255,255,255,0.10)' },
  btnDisabled: { backgroundColor: 'rgba(29,78,216,0.40)', borderColor: 'rgba(255,255,255,0.06)' },
  btnText: { color: 'white', fontWeight: '900' },
  errorText: {
    marginTop: 10,
    color: '#FCA5A5',
    textAlign: 'center',
    fontWeight: '800',
    lineHeight: 18,
  },
  linkRow: { marginTop: 12, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  linkText: { color: 'rgba(255,255,255,0.70)' },
  linkTextStrong: { color: '#93C5FD', fontWeight: '900' },
});

