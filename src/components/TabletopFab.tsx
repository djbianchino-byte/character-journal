import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { campaign } from '../data/campaign';
import { useActiveSession } from '../data/sessionStore';
import { colors, fonts, radius } from '../theme';

type Props = {
  style?: StyleProp<ViewStyle>;
};

/** Floats above the dice button while a session is running. Opens the tabletop. */
export function TabletopFab({ style }: Props) {
  const router = useRouter();
  const live = useActiveSession(campaign.id);

  if (!live) {
    return null;
  }

  return (
    <Pressable
      onPress={() => router.push(`/live/${campaign.id}?as=player` as never)}
      accessibilityRole="button"
      accessibilityLabel="Open the tabletop"
      style={({ pressed }) => [style, styles.pill, pressed && styles.pressed]}
    >
      <Text style={styles.text}>Tabletop</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.greenDeep,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontFamily: fonts.display,
    fontSize: 16,
    lineHeight: 19,
    color: colors.goldLight,
  },
  pressed: {
    opacity: 0.85,
  },
});
