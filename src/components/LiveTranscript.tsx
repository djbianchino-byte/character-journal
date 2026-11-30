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
  isDm: boolean;
  onTogglePin: (entryId: string) => void;
  interim?: Interim | null;
};

/** How close to the newest entry counts as "following" the conversation. */
const FOLLOW_THRESHOLD = 60;

export function LiveTranscript({ ref, entries, speakers, isDm, onTogglePin, interim }: Props) {
  const interimSpeaker = interim ? speakers.find(candidate => candidate.id === interim.speakerId) : undefined;
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef(new Map<string, number>());
  const following = useRef(true);
  const [showJump, setShowJump] = useState(false);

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
                canPin={isDm}
                onTogglePin={() => onTogglePin(entry.id)}
              />
            </View>
          );
        })}

        {interim ? (
          <View style={[styles.interim, interimSpeaker?.isDm ? styles.interimDm : styles.interimPlayer]}>
            <Text style={styles.interimName}>
              {interimSpeaker?.name ?? 'Someone'} · listening
            </Text>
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
  canPin: boolean;
  onTogglePin: () => void;
};

function EntryItem({ entry, name, tint, isDmSpeaker, canPin, onTogglePin }: ItemProps) {
  const pinControl = canPin ? (
    <Pressable
      onPress={onTogglePin}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`${entry.isPinned ? 'Take off focus' : 'Focus on this entry'}`}
    >
      <Text style={styles.pinAction}>{entry.isPinned ? 'Unfocus' : 'Focus'}</Text>
    </Pressable>
  ) : null;

  if (entry.type === 'roll' && entry.rollData) {
    const die = entry.rollData.die.replace(/^1d/, 'd');
    return (
      <View style={[styles.roll, entry.isPinned && styles.pinned]}>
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
        <View style={styles.rollFoot}>
          {entry.isPinned ? <Text style={styles.pinnedTag}>Focused</Text> : <View />}
          {pinControl}
        </View>
      </View>
    );
  }

  const isNote = entry.type === 'note';
  const onGreen = isDmSpeaker;
  return (
    <View
      style={[
        styles.bubble,
        onGreen ? styles.bubbleDm : styles.bubblePlayer,
        isNote && styles.bubbleNote,
        entry.isPinned && styles.pinned,
      ]}
    >
      <View style={styles.bubbleHead}>
        <View style={styles.speakerRow}>
          {isDmSpeaker ? null : <View style={[styles.dot, { backgroundColor: tint }]} />}
          <Text style={[styles.speaker, onGreen && styles.onGreen]}>
            {isNote ? `Note · ${name}` : name}
          </Text>
        </View>
        <Text style={[styles.time, onGreen && styles.onGreenSoft]}>{formatClock(entry.timestamp)}</Text>
      </View>
      <Text style={[styles.text, onGreen && styles.onGreen]}>{entry.text}</Text>
      {entry.isPinned || canPin ? (
        <View style={styles.bubbleFoot}>
          {entry.isPinned ? <Text style={[styles.pinnedTag, onGreen && styles.onGreenSoft]}>Focused</Text> : <View />}
          {pinControl}
        </View>
      ) : null}
    </View>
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
  bubbleFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  onGreen: {
    color: colors.cream,
  },
  onGreenSoft: {
    color: colors.goldLight,
  },
  pinned: {
    borderWidth: 2,
    borderColor: colors.goldDark,
    backgroundColor: colors.gold,
  },
  pinnedTag: {
    fontFamily: fonts.body,
    fontSize: 9.5,
    lineHeight: 12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.ink,
  },
  pinAction: {
    fontFamily: fonts.display,
    fontSize: 14,
    lineHeight: 17,
    color: colors.green,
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
  rollFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
});
