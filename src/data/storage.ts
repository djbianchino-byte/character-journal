import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/**
 * Key-value storage that survives a refresh. Native uses AsyncStorage. The web build
 * uses localStorage, because AsyncStorage v2 has no web backend and its reads never resolve.
 */
export async function readStorage(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
  }
  return AsyncStorage.getItem(key);
}

export async function removeStorage(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
    return;
  }
  await AsyncStorage.removeItem(key);
}

export async function writeStorage(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
    return;
  }
  await AsyncStorage.setItem(key, value);
}
