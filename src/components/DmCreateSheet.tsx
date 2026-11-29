import { Pressable, StyleSheet, Text, View } from 'react-native';

import { entityKindLabels, type EntityKind } from '../data/dmStore';
import { colors, fonts, radius } from '../theme';

const kinds: EntityKind[] = ['location', 'character', 'event', 'item'];

type Props = {
  onClose: () => void;
  onPick: (kind: EntityKind) => void;
};

/** Opened from the floating +: creates a blank entry of the chosen kind. */
export function DmCreateSheet({ onClose, onPick }: Props) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close create menu"
        style={[StyleSheet.absoluteFill, styles.scrim]}
      />

      <View style={styles.sheet}>
        <Text style={styles.heading}>Create new</Text>
        {kinds.map((kind, index) => (
          <Pressable
            key={kind}
            onPress={() => onPick(kind)}
            accessibilityRole="button"
            accessibilityLabel={`Create new ${entityKindLabels[kind].toLowerCase()}`}
            style={({ pressed }) => [
              styles.row,
              index === kinds.length - 1 && styles.rowLast,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.rowTitle}>{entityKindLabels[kind]}</Text>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}

        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={styles.close}>
          <Text style={styles.link}>Close</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: {
    backgroundColor: colors.scrim,
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 18,
    gap: 6,
    backgroundColor: colors.cardSolid,
    borderTopWidth: 1,
    borderColor: colors.border,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  heading: {
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 27,
    color: colors.ink,
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowTitle: {
    fontFamily: fonts.display,
    fontSize: 20,
    lineHeight: 23,
    color: colors.ink,
  },
  chevron: {
    fontFamily: fonts.display,
    fontSize: 22,
    color: colors.ink,
    opacity: 0.6,
  },
  link: {
    fontFamily: fonts.display,
    fontSize: 16,
    lineHeight: 20,
    color: colors.muted,
  },
  close: {
    alignSelf: 'center',
    paddingVertical: 8,
  },
  pressed: {
    opacity: 0.7,
  },
});
