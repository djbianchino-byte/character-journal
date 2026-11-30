import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, paperShadow, radius } from '../theme';

type Props = {
  onPress: () => void;
};

/** Floating + in the bottom right corner of a DM page. */
export function AddFab({ onPress }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Add to campaign"
      style={({ pressed }) => [styles.fab, { bottom: insets.bottom + 20 }, pressed && styles.pressed]}
    >
      <Text style={styles.plus}>+</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.greenDeep,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    ...paperShadow,
  },
  pressed: {
    opacity: 0.8,
  },
  plus: {
    fontFamily: fonts.display,
    fontSize: 34,
    lineHeight: 36,
    color: colors.goldLight,
  },
});
