import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fonts, radius } from '../theme';
import { SmallButton } from './AddButton';

const dice = [4, 6, 8, 10, 12, 20, 100];

type Props = {
  speakerName: string;
  onLog: (die: string, result: number) => void;
};

/** For physical dice: pick the die and type the number that came up. Opens as a sheet so the transcript keeps its room. */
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

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Log a physical dice roll"
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
      >
        <Text style={styles.toggleText}>Log a roll for {speakerName} ▸</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.root}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Close roll log" />
          <View style={styles.sheet} accessibilityRole="none">
            <View style={styles.head}>
              <Text style={styles.label}>Log a roll for {speakerName}</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={16} accessibilityRole="button" accessibilityLabel="Close roll log">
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
              <SmallButton label={`Log d${die}`} primary disabled={!valid} onPress={submit} />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  toggle: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  toggleText: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.ink,
    textDecorationLine: 'underline',
  },
  root: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.scrim,
  },
  sheet: {
    gap: 10,
    padding: 16,
    paddingBottom: 28,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardSolid,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 14,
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
    height: 44,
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
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 44,
    fontFamily: fonts.numeral,
    fontSize: 18,
    lineHeight: 22,
    color: colors.ink,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pressed: {
    opacity: 0.75,
  },
});
