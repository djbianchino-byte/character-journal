import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { entryKindLabel } from '../data/sessionDisplay';
import { type Entry, type Speaker } from '../data/sessionStore';
import { colors, fonts } from '../theme';

type Props = {
  entries: Entry[];
  speakers: Speaker[];
  onOpen: (entry: Entry) => void;
};

/** Collapsed by default. Tapping a focused message jumps to it. Tapping focused lore opens it. */
export function LivePinned({ entries, speakers, onOpen }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={() => setOpen(current => !current)}
        accessibilityRole="button"
        accessibilityLabel="Focused at the table"
        accessibilityState={{ expanded: open }}
        style={styles.head}
      >
        <Text style={styles.label}>Focused · {entries.length}</Text>
        <Text style={styles.chevron}>{open ? '▾' : '▸'}</Text>
      </Pressable>

      {open ? (
        entries.length === 0 ? (
          <Text style={styles.empty}>Nothing is in focus yet.</Text>
        ) : (
          <ScrollView style={styles.list} nestedScrollEnabled>
            {entries.map(entry => {
              const speaker = speakers.find(candidate => candidate.id === entry.speakerId);
              return (
                <Pressable
                  key={entry.id}
                  onPress={() => onOpen(entry)}
                  accessibilityRole="button"
                  accessibilityLabel={`Go to focused ${entryKindLabel(entry)}`}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                >
                  <Text style={styles.kind}>
                    {entryKindLabel(entry)}
                    {speaker && entry.type !== 'lore' ? ` · ${speaker.name}` : ''}
                  </Text>
                  <Text style={styles.preview} numberOfLines={2}>
                    {previewOf(entry)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )
      ) : null}
    </View>
  );
}

function previewOf(entry: Entry) {
  if (entry.type === 'roll' && entry.rollData) {
    return `Rolled ${entry.rollData.die.replace(/^1d/, 'd')}: ${entry.rollData.result}`;
  }
  return entry.text;
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: 4,
    backgroundColor: colors.card,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: colors.ink,
  },
  chevron: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.muted,
  },
  empty: {
    fontFamily: fonts.displayItalic,
    fontSize: 13,
    lineHeight: 17,
    color: colors.muted,
    marginTop: 6,
  },
  list: {
    maxHeight: 150,
    marginTop: 4,
  },
  row: {
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.borderSoft,
  },
  kind: {
    fontFamily: fonts.body,
    fontSize: 9.5,
    lineHeight: 13,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  preview: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.ink,
  },
  pressed: {
    opacity: 0.7,
  },
});
