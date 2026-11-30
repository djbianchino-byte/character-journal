import { useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { type Entry, type Speaker } from '../data/sessionStore';
import { colors, fonts } from '../theme';
import { formatClock } from './LiveTimer';
import { type Interim } from './useSpeechRecorder';

export type TranscriptHandle = {
  scrollTo(entryId: string): void;
};

type Props = {
  ref?: Ref<TranscriptHandle>;
  entries: Entry[];
  speakers: Speaker[];
  /** The DM can focus messages by holding them down. */
  isDm: boolean;
  onTogglePin: (entryId: string) => void;
  /** Opens the location, character, event or item a lore entry points at. */
  onOpenLore?: (entry: Entry) => void;
  interim?: Interim | null;
};

/** How close to the newest entry counts as "following" the conversation. */
const FOLLOW_THRESHOLD = 60;

export function LiveTranscript({ ref, entries, speakers, isDm, onTogglePin, onOpenLore, interim }: Props) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef(new Map<string, number>());
  const following = useRef(true);
  const [showJump, setShowJump] = useState(false);
  const interimSpeaker = interim ? speakers.find(candidate => candidate.id === interim.speakerId) : undefined;

  useImperativeHandle(ref, () => ({
    scrollTo(entryId) {
      const y = positions.current.get(entryId);
      if (y === undefined) {
        return;
      }
      following.current = false;
      setShowJump(true);
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 16), animated: true });
    },
  }));

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const distance = contentSize.height - (contentOffset.y + layoutMeasurement.height);
    const atEnd = distance < FOLLOW_THRESHOLD;
    following.current = atEnd;
    setShowJump(!atEnd);
  }

  function jumpToLatest() {
    following.current = true;
    setShowJump(false);
    scrollRef.current?.scrollToEnd({ animated: true });
  }

  return (
    <View style={styles.wrap}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.thread}
        onScroll={handleScroll}
        scrollEventThrottle={64}
        onContentSizeChange={() => {
          if (following.current) {
            scrollRef.current?.scrollToEnd({ animated: true });
          }
        }}
      >
        {entries.length === 0 ? (
          <Text style={styles.empty}>
            The transcript is empty. Record a voice or type a line to start it.
          </Text>
        ) : null}

        {entries.map(entry => {
          const speaker = speakers.find(candidate => candidate.id === entry.speakerId);
          return (
            <View
              key={entry.id}
              onLayout={event => positions.current.set(entry.id, event.nativeEvent.layout.y)}
            >
              <EntryItem
                entry={entry}
                name={speaker?.name ?? 'Unknown'}
                tint={speaker?.tint ?? colors.muted}
                isDmSpeaker={speaker?.isDm ?? false}
                canFocus={isDm}
                onToggleFocus={() => onTogglePin(entry.id)}
                onOpenLore={onOpenLore ? () => onOpenLore(entry) : undefined}
              />
            </View>
          );
        })}

        {interim ? (
          <View style={[styles.interim, interimSpeaker?.isDm ? styles.interimDm : styles.interimPlayer]}>
            <Text style={styles.interimName}>{interimSpeaker?.name ?? 'Someone'} · listening</Text>
            <Text style={styles.interimText}>{interim.text}</Text>
          </View>
        ) : null}
      </ScrollView>

      {showJump ? (
        <Pressable
          onPress={jumpToLatest}
          accessibilityRole="button"
          accessibilityLabel="Jump to latest"
          style={({ pressed }) => [styles.jump, pressed && styles.pressed]}
        >
          <Text style={styles.jumpText}>Jump to latest ↓</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

type ItemProps = {
  entry: Entry;
  name: string;
  tint: string;
  isDmSpeaker: boolean;
  canFocus: boolean;
  onToggleFocus: () => void;
  onOpenLore?: () => void;
};

function EntryItem({ entry, name, tint, isDmSpeaker, canFocus, onToggleFocus, onOpenLore }: ItemProps) {
  // Holding a message focuses it for the table. Focused messages stay where they happened.
  const focusGesture = canFocus
    ? { onLongPress: onToggleFocus, delayLongPress: 350 }
    : {};
  const focusHint = canFocus
    ? entry.isPinned
      ? 'Hold to take off focus'
      : 'Hold to focus'
    : undefined;

  if (entry.type === 'lore') {
    return (
      <Pressable
        onPress={onOpenLore}
        disabled={!onOpenLore}
        accessibilityRole="button"
        accessibilityLabel={`Open ${entry.text}`}
        style={({ pressed }) => [styles.lore, pressed && styles.pressed]}
      >
        <View style={styles.bubbleHead}>
          <Text style={styles.loreKind}>Lore · {entry.refKind ?? 'entry'}</Text>
          <Text style={styles.focusedTag}>Focused</Text>
        </View>
        <Text style={styles.loreTitle}>{entry.text}</Text>
        <Text style={styles.loreHint}>Tap to open</Text>
      </Pressable>
    );
  }

  if (entry.type === 'roll' && entry.rollData) {
    const die = entry.rollData.die.replace(/^1d/, 'd');
    return (
      <Pressable
        {...focusGesture}
        accessibilityHint={focusHint}
        style={[styles.roll, entry.isPinned && styles.focused]}
      >
        <View style={styles.rollHead}>
          <Text style={styles.rollLabel}>Dice roll</Text>
          <Text style={styles.time}>{formatClock(entry.timestamp)}</Text>
        </View>
        <View style={styles.rollBody}>
          <Text style={styles.rollText}>
            {name} rolled a {die}
          </Text>
          <Text style={styles.rollResult}>{entry.rollData.result}</Text>
        </View>
        {entry.isPinned ? <Text style={styles.focusedTag}>Focused</Text> : null}
      </Pressable>
    );
  }

  const isNote = entry.type === 'note';
  const onGreen = isDmSpeaker;
  return (
    <Pressable
      {...focusGesture}
      accessibilityHint={focusHint}
      style={[
        styles.bubble,
        onGreen ? styles.bubbleDm : styles.bubblePlayer,
        isNote && styles.bubbleNote,
        entry.isPinned && styles.focused,
      ]}
    >
      <View style={styles.bubbleHead}>
        <View style={styles.speakerRow}>
          {isDmSpeaker ? null : <View style={[styles.dot, { backgroundColor: tint }]} />}
          <Text style={[styles.speaker, onGreen && styles.onGreen]}>{isNote ? `Note · ${name}` : name}</Text>
        </View>
        <Text style={[styles.time, onGreen && styles.onGreenSoft]}>{formatClock(entry.timestamp)}</Text>
      </View>
      <Text style={[styles.text, onGreen && styles.onGreen]}>{entry.text}</Text>
      {entry.isPinned ? (
        <Text style={[styles.focusedTag, onGreen && styles.onGreenSoft]}>Focused</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    minHeight: 120,
  },
  scroll: {
    flex: 1,
  },
  thread: {
    paddingVertical: 8,
    gap: 8,
  },
  empty: {
    fontFamily: fonts.displayItalic,
    fontSize: 14,
    lineHeight: 19,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 24,
  },
  bubble: {
    maxWidth: '84%',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 3,
  },
  bubbleDm: {
    alignSelf: 'flex-end',
    backgroundColor: colors.green,
    borderColor: '#1c2a17',
  },
  bubblePlayer: {
    alignSelf: 'flex-start',
    backgroundColor: colors.cardSolid,
  },
  bubbleNote: {
    borderStyle: 'dashed',
  },
  bubbleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  speakerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  speaker: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.ink,
    flexShrink: 1,
  },
  time: {
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 13,
    color: colors.muted,
  },
  text: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.ink,
  },
  onGreen: {
    color: colors.cream,
  },
  onGreenSoft: {
    color: colors.goldLight,
  },
  focused: {
    borderWidth: 2,
    borderColor: colors.goldDark,
    backgroundColor: colors.gold,
  },
  focusedTag: {
    fontFamily: fonts.body,
    fontSize: 9.5,
    lineHeight: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.ink,
  },
  roll: {
    alignSelf: 'center',
    width: '88%',
    borderWidth: 1,
    borderColor: colors.goldDark,
    borderRadius: 6,
    backgroundColor: 'rgba(233, 211, 155, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 4,
  },
  rollHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rollLabel: {
    fontFamily: fonts.body,
    fontSize: 9.5,
    lineHeight: 12,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  rollBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rollText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 19,
    color: colors.ink,
  },
  rollResult: {
    fontFamily: fonts.numeral,
    fontSize: 30,
    lineHeight: 33,
    color: colors.ink,
  },
  lore: {
    alignSelf: 'stretch',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 6,
    backgroundColor: colors.parchmentLight,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  loreKind: {
    fontFamily: fonts.body,
    fontSize: 9.5,
    lineHeight: 12,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  loreTitle: {
    fontFamily: fonts.display,
    fontSize: 19,
    lineHeight: 22,
    color: colors.ink,
  },
  loreHint: {
    fontFamily: fonts.displayItalic,
    fontSize: 12,
    lineHeight: 16,
    color: colors.muted,
  },
  interim: {
    maxWidth: '84%',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.borderSoft,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 3,
  },
  interimDm: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(48, 67, 42, 0.12)',
  },
  interimPlayer: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 252, 246, 0.5)',
  },
  interimName: {
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  interimText: {
    fontFamily: fonts.displayItalic,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkSoft,
  },
  jump: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardSolid,
  },
  jumpText: {
    fontFamily: fonts.display,
    fontSize: 14,
    lineHeight: 17,
    color: colors.ink,
  },
  pressed: {
    opacity: 0.75,
  },
});
