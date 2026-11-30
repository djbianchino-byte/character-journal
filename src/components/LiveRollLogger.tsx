import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fonts, radius } from '../theme';

const dice = [4, 6, 8, 10, 12, 20, 100];

type Props = {
  speakerName: string;
  onLog: (die: string, result: number) => void;
};

/** For physical dice: pick the die and type the number that came up. */
export function LiveRollLogger({ speakerName, onLog }: Props) {
  const [open, setOpen] = useState(false);
  const [die, setDie] = useState(20);
  const [value, setValue] = useState('');

  const number = Number(value);
  const valid = value.trim() !== '' && Number.isInteger(number) && number >= 1 && number <= die * 10;

  function submit() {
    if (!valid) {
      return;
    }
    onLog(`d${die}`, number);
    setValue('');
  }

  if (!open) {
    return (
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Log a physical dice roll"
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
      >
        <Text style={styles.toggleText}>Log a roll for {speakerName} ▸</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.panel}>
      <View style={styles.head}>
        <Text style={styles.label}>Log a roll for {speakerName}</Text>
        <Pressable onPress={() => setOpen(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close roll log">
          <Text style={styles.close}>✕</Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dice}>
        {dice.map(sides => {
          const active = sides === die;
          return (
            <Pressable
              key={sides}
              onPress={() => setDie(sides)}
              accessibilityRole="button"
              accessibilityLabel={`Select d${sides}`}
              accessibilityState={{ selected: active }}
              style={[styles.die, active && styles.dieActive]}
            >
              <Text style={[styles.dieText, active && styles.dieTextActive]}>d{sides}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.entry}>
        <TextInput
          value={value}
          onChangeText={next => setValue(next.replace(/[^0-9]/g, ''))}
          onSubmitEditing={submit}
          keyboardType="number-pad"
          placeholder={`Result, 1–${die * 10 > 100 ? 100 : die}`}
          placeholderTextColor={colors.muted}
          accessibilityLabel="Rolled result"
          style={styles.input}
          maxLength={3}
        />
        <Pressable
          onPress={submit}
          disabled={!valid}
          accessibilityRole="button"
          accessibilityLabel="Log roll"
          accessibilityState={{ disabled: !valid }}
          style={({ pressed }) => [styles.log, !valid && styles.logDisabled, pressed && valid && styles.pressed]}
        >
          <Text style={styles.logText}>Log d{die}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  toggle: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  toggleText: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.ink,
    textDecorationLine: 'underline',
  },
  panel: {
    gap: 8,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: radius.card,
    backgroundColor: colors.card,
    padding: 10,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  close: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.ink,
    opacity: 0.7,
  },
  dice: {
    gap: 6,
  },
  die: {
    width: 52,
    height: 34,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    backgroundColor: 'rgba(234, 214, 187, 0.62)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dieActive: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  dieText: {
    fontFamily: fonts.numeral,
    fontSize: 14,
    lineHeight: 17,
    color: colors.ink,
  },
  dieTextActive: {
    color: colors.goldLight,
  },
  entry: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    fontFamily: fonts.numeral,
    fontSize: 18,
    lineHeight: 22,
    color: colors.ink,
    backgroundColor: 'rgba(255, 252, 246, 0.85)',
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  log: {
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: '#1c2a17',
    backgroundColor: colors.green,
  },
  logDisabled: {
    opacity: 0.45,
  },
  logText: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.goldLight,
  },
  pressed: {
    opacity: 0.75,
  },
});
