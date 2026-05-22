import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppRouter } from './src/navigation/AppRouter';
import { I18nProvider } from './src/i18n/I18nProvider';
import { AuthProvider } from './src/features/auth/AuthProvider';

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <SafeAreaProvider>
          <AppRouter />
          <StatusBar style="auto" />
        </SafeAreaProvider>
      </AuthProvider>
    </I18nProvider>
  );
}
