import { Pressable, StyleSheet, Text, View } from 'react-native';

import { type Speaker } from '../data/sessionStore';
import { colors, fonts } from '../theme';

type Props = {
  /** The one speaker this device controls. Everyone else's lines are read-only here. */
  me: Speaker;
  recording: boolean;
  onToggleRecord: () => void;
};

export function LiveSpeakers({ me, recording, onToggleRecord }: Props) {
  return (
    <View style={styles.row}>
      <View style={styles.who}>
        <View style={[styles.dot, { backgroundColor: me.tint }]} />
        <Text style={styles.name} numberOfLines={1}>
          Speaking as {me.name}
        </Text>
      </View>
      <Pressable
        onPress={onToggleRecord}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={recording ? `Stop recording ${me.name}` : `Record ${me.name}`}
        accessibilityState={{ selected: recording }}
        style={({ pressed }) => [styles.record, recording && styles.recording, pressed && styles.pressed]}
      >
        <Text style={[styles.recordText, recording && styles.recordingText]}>
          {recording ? '● Stop' : 'Record'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: 999,
    backgroundColor: colors.card,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 4,
  },
  who: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  name: {
    fontFamily: fonts.display,
    fontSize: 16,
    lineHeight: 19,
    color: colors.ink,
    flexShrink: 1,
  },
  record: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.parchmentLight,
  },
  recording: {
    backgroundColor: colors.hp,
    borderColor: colors.hp,
  },
  recordText: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 0.6,
    color: colors.ink,
  },
  recordingText: {
    color: colors.cream,
  },
  pressed: {
    opacity: 0.75,
  },
});
