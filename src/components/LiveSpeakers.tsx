import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { type Speaker } from '../data/sessionStore';
import { colors, fonts } from '../theme';

type Props = {
  speakers: Speaker[];
  selectedId: string;
  recordingId: string | null;
  onSelect: (speakerId: string) => void;
  onToggleRecord: (speakerId: string) => void;
};

/** One row per speaker: select them for typed lines and rolls, or record their voice. */
export function LiveSpeakers({ speakers, selectedId, recordingId, onSelect, onToggleRecord }: Props) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {speakers.map(speaker => {
        const selected = speaker.id === selectedId;
        const recording = speaker.id === recordingId;
        const label = speaker.isDm ? 'DM' : speaker.name;
        return (
          <View key={speaker.id} style={[styles.chip, selected && styles.chipSelected]}>
            <Pressable
              onPress={() => onSelect(speaker.id)}
              accessibilityRole="button"
              accessibilityLabel={`Select ${speaker.name}`}
              accessibilityState={{ selected }}
              style={styles.name}
            >
              <View style={[styles.dot, { backgroundColor: speaker.tint }]} />
              <Text style={[styles.nameText, selected && styles.nameTextSelected]} numberOfLines={1}>
                {label}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => onToggleRecord(speaker.id)}
              accessibilityRole="button"
              accessibilityLabel={recording ? `Stop recording ${speaker.name}` : `Record ${speaker.name}`}
              accessibilityState={{ selected: recording }}
              style={[styles.record, recording && styles.recording]}
            >
              <Text style={[styles.recordText, recording && styles.recordingText]}>
                {recording ? '● Stop' : 'Record'}
              </Text>
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: 999,
    backgroundColor: colors.card,
    paddingLeft: 10,
    paddingRight: 4,
    paddingVertical: 4,
    gap: 8,
  },
  chipSelected: {
    borderColor: colors.border,
    backgroundColor: colors.cardSolid,
  },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    maxWidth: 120,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  nameText: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.inkSoft,
  },
  nameTextSelected: {
    color: colors.ink,
  },
  record: {
    paddingHorizontal: 10,
    paddingVertical: 5,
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
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.6,
    color: colors.ink,
  },
  recordingText: {
    color: colors.cream,
  },
});
