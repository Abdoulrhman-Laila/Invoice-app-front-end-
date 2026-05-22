import React from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { useI18n } from '../i18n/I18nProvider';

function DotsLoader() {
  const a1 = React.useRef(new Animated.Value(0)).current;
  const a2 = React.useRef(new Animated.Value(0)).current;
  const a3 = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const dot = (v, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: 1, duration: 420, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 420, useNativeDriver: true }),
        ]),
      );

    const anim = Animated.parallel([dot(a1, 0), dot(a2, 140), dot(a3, 280)]);
    anim.start();
    return () => anim.stop();
  }, [a1, a2, a3]);

  const dotStyle = (v) => ({
    opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) }],
  });

  return (
    <View style={styles.dotsRow} accessibilityRole="progressbar" accessibilityLabel="loading">
      <Animated.View style={[styles.dot, dotStyle(a1)]} />
      <Animated.View style={[styles.dot, dotStyle(a2)]} />
      <Animated.View style={[styles.dot, dotStyle(a3)]} />
    </View>
  );
}

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();

  const floatAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );

    anim.start();
    return () => anim.stop();
  }, [floatAnim]);

  const floatStyle = {
    transform: [
      {
        translateY: floatAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -8],
        }),
      },
    ],
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + 16 }]}>
      <View style={styles.hero}>
        <Animated.View style={[styles.heroIconWrap, floatStyle]}>
          <MaterialCommunityIcons name="file-document-outline" size={44} color="white" />
          <View style={styles.heroIconBadge}>
            <Ionicons name="checkmark" size={14} color="#0B1220" />
          </View>
        </Animated.View>
        <Text style={styles.title}>{t('home.welcome')}</Text>
        <Text style={styles.subtitle}>{t('home.subtitle')}</Text>
      </View>

      <View style={styles.animationCard}>
        <Text style={styles.animationHint}>{t('home.hintTabs')}</Text>
        <DotsLoader />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
    backgroundColor: '#0B1220',
  },
  hero: {
    alignItems: 'center',
    paddingVertical: 10,
    marginBottom: 14,
  },
  heroIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121B2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
    marginBottom: 12,
  },
  heroIconBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 999,
    backgroundColor: '#60A5FA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#0B1220',
  },
  title: {
    color: 'white',
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 14,
    textAlign: 'center',
  },
  animationCard: {
    backgroundColor: '#121B2E',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: 'center',
  },
  animationHint: {
    color: 'rgba(255,255,255,0.80)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 10,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#93C5FD',
  },
});

