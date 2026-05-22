import { STORAGE_KEYS } from '../../storage/keys';
import { getJSON, setJSON } from '../../storage/storage';

const DEFAULTS = Object.freeze({
  version: 1,
  language: 'ar', // 'ar' | 'en'
  isRTL: true,
});

function normalizeSettings(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULTS };
  }
  const language = raw.language === 'en' ? 'en' : 'ar';
  const isRTL = Boolean(raw.isRTL);
  return {
    version: Number(raw.version) || DEFAULTS.version,
    language,
    isRTL,
  };
}

export async function getSettings() {
  return normalizeSettings(await getJSON(STORAGE_KEYS.SETTINGS, null));
}

export async function setSettings(next) {
  const merged = normalizeSettings({ ...(await getSettings()), ...next });
  await setJSON(STORAGE_KEYS.SETTINGS, merged);
  return merged;
}

export async function setLanguage(language) {
  return setSettings({ language, isRTL: language === 'ar' });
}
