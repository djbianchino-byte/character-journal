import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { entityKindLabels, togglePin, type DmEntity, type EntityKind } from '../data/dmStore';
import { colors, fonts, radius } from '../theme';
import { AddButton } from './AddButton';
import { PinToggle } from './PinToggle';

const kinds: EntityKind[] = ['location', 'character', 'event', 'item'];

type Props = {
  campaignId: string;
  entities: DmEntity[];
  onClose: () => void;
  onCreate: (kind: EntityKind) => void;
};

/** Opened from Pinned to campaign: choose a kind, then pin existing entries or create a new one. */
export function DmPinSheet({ campaignId, entities, onClose, onCreate }: Props) {
  const [kind, setKind] = useState<EntityKind | null>(null);

  return (
    <View style={StyleSheet.absoluteFill}>
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close add menu"
        style={[StyleSheet.absoluteFill, styles.scrim]}
      />

      <View style={styles.sheet}>
        {kind === null ? (
          <>
            <Text style={styles.heading}>Pin to campaign</Text>
            {kinds.map((option, index) => (
              <Pressable
                key={option}
                onPress={() => setKind(option)}
                accessibilityRole="button"
                accessibilityLabel={`Choose ${entityKindLabels[option]}`}
                style={({ pressed }) => [
                  styles.row,
                  index === kinds.length - 1 && styles.rowLast,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.rowTitle}>{entityKindLabels[option]}</Text>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            ))}
          </>
        ) : (
          <>
            <View style={styles.headRow}>
              <Pressable
                onPress={() => setKind(null)}
                accessibilityRole="button"
                accessibilityLabel="Back to kinds"
                hitSlop={8}
              >
                <Text style={styles.link}>‹ Back</Text>
              </Pressable>
              <Text style={styles.heading}>{entityKindLabels[kind]}s</Text>
            </View>

            <ScrollView style={styles.list}>
              {entities.filter(entry => entry.kind === kind).length === 0 ? (
                <Text style={styles.empty}>None yet.</Text>
              ) : (
                entities
                  .filter(entry => entry.kind === kind)
                  .map((entity, index, all) => (
                    <View
                      key={entity.id}
                      style={[styles.pickRow, index === all.length - 1 && styles.rowLast]}
                    >
                      <Text style={styles.pickTitle} numberOfLines={1}>
                        {entity.title}
                      </Text>
                      <PinToggle
                        pinned={entity.pinned}
                        onToggle={() => togglePin(campaignId, entity.id)}
                        title={entity.title}
                      />
                    </View>
                  ))
              )}
            </ScrollView>

            <AddButton
              label={`+ Create new ${entityKindLabels[kind].toLowerCase()}`}
              primary
              onPress={() => onCreate(kind)}
            />
          </>
        )}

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
    maxHeight: '70%',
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
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  list: {
    flexGrow: 0,
  },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
  },
  pickTitle: {
    flex: 1,
    fontFamily: fonts.display,
    fontSize: 18,
    lineHeight: 21,
    color: colors.ink,
  },
  empty: {
    fontFamily: fonts.displayItalic,
    fontSize: 14,
    lineHeight: 19,
    color: colors.muted,
    paddingVertical: 8,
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
