import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts, radius } from '../theme';

type Props = {
  label: string;
  onPress: () => void;
  primary?: boolean;
};

/** Full-width action used at the bottom of lists. */
export function AddButton({ label, onPress, primary }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.button,
        primary ? styles.primary : styles.secondary,
        pressed && styles.pressed,
      ]}
    >
      <Text style={primary ? styles.primaryText : styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 46,
    marginTop: 4,
    borderRadius: radius.card,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    borderColor: colors.greenDeep,
    backgroundColor: colors.green,
  },
  secondary: {
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  pressed: {
    opacity: 0.75,
  },
  primaryText: {
    fontFamily: fonts.display,
    fontSize: 18,
    lineHeight: 21,
    color: colors.goldLight,
  },
  secondaryText: {
    fontFamily: fonts.display,
    fontSize: 17,
    lineHeight: 20,
    color: colors.ink,
  },
});

type SmallButtonProps = {
  label: string;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
};

/** Compact button for inline actions such as Send, Save or Retry. Keeps the 44pt touch height. */
export function SmallButton({ label, onPress, primary, disabled, accessibilityLabel }: SmallButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={6}
      style={({ pressed }) => [
        smallStyles.base,
        primary ? smallStyles.primary : smallStyles.secondary,
        disabled && smallStyles.disabled,
        pressed && !disabled && smallStyles.pressed,
      ]}
    >
      <Text style={primary ? smallStyles.primaryText : smallStyles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

const smallStyles = StyleSheet.create({
  base: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radius.card,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    borderColor: colors.greenDeep,
    backgroundColor: colors.green,
  },
  secondary: {
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  primaryText: {
    fontFamily: fonts.display,
    fontSize: 16,
    lineHeight: 19,
    color: colors.goldLight,
  },
  secondaryText: {
    fontFamily: fonts.display,
    fontSize: 16,
    lineHeight: 19,
    color: colors.ink,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.75,
  },
});