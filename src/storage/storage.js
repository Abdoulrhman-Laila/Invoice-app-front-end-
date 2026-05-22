import AsyncStorage from '@react-native-async-storage/async-storage';

export async function getJSON(key, fallbackValue) {
  const raw = await AsyncStorage.getItem(key);
  if (raw == null) return fallbackValue;
  return JSON.parse(raw);
}

export async function setJSON(key, value) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function removeItem(key) {
  await AsyncStorage.removeItem(key);
}

