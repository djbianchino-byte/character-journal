import { useFonts } from 'expo-font';
import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { resetCharacterSheet } from '../data/sheet';
import { hydrateSessions } from '../data/sessionStore';
import { colors } from '../theme';

/** Player sheet pages. A fresh web launch on one of these opens the campaign list instead. */
const SHEET_PATHS = ['/character', '/journal', '/inventory', '/features', '/profile', '/abilities', '/dice'];

export default function RootLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const launched = useRef(false);

  const [fontsLoaded, fontError] = useFonts({
    'IM Fell English': require('../../assets/fonts/IMFellEnglish-Regular.ttf'),
    'IM Fell English Italic': require('../../assets/fonts/IMFellEnglish-Italic.ttf'),
    MedievalSharp: require('../../assets/fonts/MedievalSharp-Regular.ttf'),
    'Kingthings Petrock': require('../../assets/fonts/KingthingsPetrock-Bold.ttf'),
    Lingo: require('../../assets/fonts/Lingo-Regular.ttf'),
  });
  const [sessionsReady, setSessionsReady] = useState(false);

  useEffect(() => {
    // Restores an active session, its transcript and its start time after a refresh.
    hydrateSessions().finally(() => {
      resetCharacterSheet();
      setSessionsReady(true);
    });
  }, []);

  useEffect(() => {
    if (launched.current) {
      return;
    }
    launched.current = true;
    if (Platform.OS === 'web' && SHEET_PATHS.includes(pathname)) {
      router.replace('/' as never);
    }
  }, [pathname, router]);

  if ((!fontsLoaded && !fontError) || !sessionsReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: colors.backdrop },
        }}
      >
        <Stack.Screen
          name="abilities"
          options={{
            presentation: 'transparentModal',
            animation: 'fade',
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
        <Stack.Screen
          name="dice"
          options={{
            presentation: 'transparentModal',
            animation: 'fade',
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}
