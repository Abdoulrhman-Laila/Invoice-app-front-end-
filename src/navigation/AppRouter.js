import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { HomeScreen } from '../screens/HomeScreen';
import { InvoicesScreen } from '../screens/InvoicesScreen';
import { CustomersScreen } from '../screens/CustomersScreen';
import { ProductsScreen } from '../screens/ProductsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { NewInvoiceScreen } from '../screens/NewInvoiceScreen';
import { InvoiceDetailsScreen } from '../screens/InvoiceDetailsScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { useI18n } from '../i18n/I18nProvider';
import { useAuth } from '../features/auth/AuthProvider';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const { t } = useI18n();

  return (
    <Tab.Navigator
      screenOptions={({ route, navigation }) => ({
        headerShown: true,
        headerStyle: { backgroundColor: '#0B1220' },
        headerTitleStyle: { color: 'white' },
        headerTintColor: 'white',
        headerShadowVisible: false,
        headerLeft: () => {
          if (route.name === 'Home') return null;

          return (
            <Pressable
              onPress={() => navigation.navigate('Home')}
              hitSlop={10}
              style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.75 }]}
            >
              <Ionicons name="arrow-back" size={22} color="white" />
            </Pressable>
          );
        },
        tabBarActiveTintColor: '#60A5FA',
        tabBarInactiveTintColor: 'rgba(255,255,255,0.65)',
        tabBarStyle: { backgroundColor: '#0B1220', borderTopColor: 'rgba(255,255,255,0.08)' },
        tabBarIcon: ({ color, size, focused }) => {
          const s = size ?? 22;

          switch (route.name) {
            case 'Home':
              return <Ionicons name={focused ? 'home' : 'home-outline'} size={s} color={color} />;
            case 'Invoices':
              return (
                <MaterialCommunityIcons
                  name={focused ? 'file-document' : 'file-document-outline'}
                  size={s}
                  color={color}
                />
              );
            case 'Customers':
              return (
                <Ionicons
                  name={focused ? 'people' : 'people-outline'}
                  size={s}
                  color={color}
                />
              );
            case 'Products':
              return (
                <Ionicons
                  name={focused ? 'cube' : 'cube-outline'}
                  size={s}
                  color={color}
                />
              );
            case 'Settings':
              return (
                <Ionicons
                  name={focused ? 'settings' : 'settings-outline'}
                  size={s}
                  color={color}
                />
              );
            default:
              return <Ionicons name="ellipse" size={s} color={color} />;
          }
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('nav.appTitle') }} />
      <Tab.Screen name="Invoices" component={InvoicesScreen} options={{ title: t('nav.invoices') }} />
      <Tab.Screen
        name="Customers"
        component={CustomersScreen}
        options={{ title: t('nav.customers') }}
      />
      <Tab.Screen name="Products" component={ProductsScreen} options={{ title: t('nav.products') }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: t('nav.settings') }} />
    </Tab.Navigator>
  );
}

function AppStack() {
  const { t } = useI18n();

  return (
    <Stack.Navigator initialRouteName="Main">
      <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="NewInvoice" component={NewInvoiceScreen} options={{ title: t('nav.newInvoice') }} />
      <Stack.Screen
        name="InvoiceDetails"
        component={InvoiceDetailsScreen}
        options={{ title: t('nav.invoiceDetails') }}
      />
    </Stack.Navigator>
  );
}

function AuthStack() {
  const { t } = useI18n();

  return (
    <Stack.Navigator initialRouteName="Login">
      <Stack.Screen
        name="Login"
        component={LoginScreen}
        options={{ headerShown: false, title: t('auth.loginTitle') }}
      />
      <Stack.Screen
        name="Register"
        component={RegisterScreen}
        options={{ headerShown: false, title: t('auth.registerTitle') }}
      />
    </Stack.Navigator>
  );
}

export function AppRouter() {
  const { hydrating, isLoggedIn } = useAuth();
  const [navLoading, setNavLoading] = React.useState(false);
  const loadingTimerRef = React.useRef(null);

  React.useEffect(() => {
    return () => {
      if (loadingTimerRef.current) clearTimeout(loadingTimerRef.current);
    };
  }, []);

  const onStateChange = React.useCallback(() => {
    setNavLoading(true);
    if (loadingTimerRef.current) clearTimeout(loadingTimerRef.current);
    loadingTimerRef.current = setTimeout(() => setNavLoading(false), 350);
  }, []);

  return (
    <View style={styles.root}>
      <NavigationContainer onStateChange={onStateChange}>
        {hydrating ? (
          <View style={styles.hydrateScreen}>
            <ActivityIndicator size="small" color="#60A5FA" />
          </View>
        ) : isLoggedIn ? (
          <AppStack />
        ) : (
          <AuthStack />
        )}
      </NavigationContainer>

      {navLoading ? (
        <View pointerEvents="none" style={styles.loadingOverlay}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="small" color="#60A5FA" />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  hydrateScreen: {
    flex: 1,
    backgroundColor: '#0B1220',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerBtn: {
    marginLeft: 8,
    padding: 6,
    borderRadius: 999,
  },
  loadingOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingCard: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(18, 27, 46, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },
});

