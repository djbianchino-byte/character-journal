import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { hydrateSessions } from '../data/sessionStore';
import { colors } from '../theme';

export default function RootLayout() {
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
    hydrateSessions().finally(() => setSessionsReady(true));
  }, []);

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
