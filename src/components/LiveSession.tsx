import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { speakersFor, DM_SPEAKER_ID, endSession, identityFor, addNote, addRoll, addSpeech, toggleFocusEntry, useActiveSession, useSaveError, useSessionEntries } from '../data/sessionStore';
import { colors, fonts, radius } from '../theme';
import { LiveEndDialog } from './LiveEndDialog';
import { LivePinned } from './LivePinned';
import { LiveRollLogger } from './LiveRollLogger';
import { LiveSpeakers } from './LiveSpeakers';
import { LiveTimer } from './LiveTimer';
import { LiveTranscript, type TranscriptHandle } from './LiveTranscript';
import { useSpeechRecorder } from './useSpeechRecorder';

type Props = {
  campaignId: string;
  isDm: boolean;
  syncError: string | null;
  /** Fixed transcript height when shown inside a scrolling page. Otherwise it fills the space. */
  transcriptHeight?: number;
  onOpenLore?: () => void;
  onEnded: () => void;
};

/** The running session: timer, focus, transcript, and this device's controls. */
export function LiveSession({ campaignId, isDm, syncError, transcriptHeight, onOpenLore, onEnded }: Props) {
  const insets = useSafeAreaInsets();
  const session = useActiveSession(campaignId);
  const entries = useSessionEntries(session?.id ?? null);
  const speakers = speakersFor(campaignId);
  const identity = identityFor(campaignId);
  const meId = isDm ? DM_SPEAKER_ID : identity.characterId;
  const me = speakers.find(speaker => speaker.id === meId) ?? {
    id: meId,
    name: identity.name,
    tint: '#7a5c1f',
    isDm: false,
  };
  const recorder = useSpeechRecorder();
  const saveError = useSaveError();
  const transcriptRef = useRef<TranscriptHandle>(null);
  const [draft, setDraft] = useState('');
  const [noteMode, setNoteMode] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const [ending, setEnding] = useState(false);

  if (!session) {
    return (
      <View style={styles.column}>
        <Text style={styles.body}>The table is not live right now.</Text>
      </View>
    );
  }

  const activeSession = session;
  const focused = entries
    .filter(entry => entry.isPinned)
    .sort((a, b) => (a.pinnedAt ?? 0) - (b.pinnedAt ?? 0));

  function toggleRecord() {
    if (recorder.speakerId === meId) {
      recorder.stop();
      return;
    }
    recorder.start(meId, activeSession.id);
  }

  function submitDraft() {
    const text = draft.trim();
    if (!text) {
      return;
    }
    if (isDm && noteMode) {
      addNote(activeSession.id, DM_SPEAKER_ID, text, true);
    } else {
      addSpeech(activeSession.id, meId, text);
    }
    setDraft('');
  }

  function endNow() {
    if (ending) {
      return;
    }
    setEnding(true);
    recorder.stop();
    endSession(activeSession.id);
    setEndOpen(false);
    setEnding(false);
    onEnded();
  }

  return (
    <KeyboardAvoidingView style={transcriptHeight ? undefined : styles.column} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.statusRow}>
        <LiveTimer startedAt={activeSession.startedAt} />
        <View style={styles.statusActions}>
          {isDm && onOpenLore ? (
            <Pressable onPress={onOpenLore} hitSlop={10} accessibilityRole="button" accessibilityLabel="Open the lore">
              <Text style={styles.link}>Lore</Text>
            </Pressable>
          ) : null}
          {isDm ? (
            <Pressable
              onPress={() => setEndOpen(true)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="End session"
            >
              <Text style={styles.endLink}>End session</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {recorder.speakerId ? (
        <Text style={styles.recBadge} accessibilityLiveRegion="polite">
          ● Recording {me.name}
        </Text>
      ) : null}

      {syncError ? <Text style={styles.notice}>Not connected to the table: {syncError}</Text> : null}
      {saveError ? <Text style={styles.notice}>Not saved to the table: {saveError}</Text> : null}
      {!recorder.supported ? <Text style={styles.notice}>{recorder.unsupportedReason}</Text> : null}

      {recorder.error ? (
        <View style={styles.errorBox} accessibilityLiveRegion="polite">
          <Text style={styles.errorText}>{recorder.error.message}</Text>
          <View style={styles.errorActions}>
            <Pressable
              onPress={() => recorder.start(recorder.error?.speakerId ?? meId, activeSession.id)}
              accessibilityRole="button"
              accessibilityLabel="Retry recording"
              style={({ pressed }) => [styles.errorButton, pressed && styles.pressed]}
            >
              <Text style={styles.errorButtonText}>Retry</Text>
            </Pressable>
            <Pressable
              onPress={() => recorder.clearError()}
              accessibilityRole="button"
              accessibilityLabel="Type the entry instead"
              style={({ pressed }) => [styles.errorButton, pressed && styles.pressed]}
            >
              <Text style={styles.errorButtonText}>Type instead</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      <View style={styles.gap}>
        <LivePinned entries={focused} speakers={speakers} onOpen={entryId => transcriptRef.current?.scrollTo(entryId)} />
      </View>

      <View style={transcriptHeight ? [styles.thread, { height: transcriptHeight, flex: 0 }] : styles.thread}>
        <LiveTranscript
          ref={transcriptRef}
          entries={entries}
          speakers={speakers}
          isDm={isDm}
          onTogglePin={toggleFocusEntry}
          interim={recorder.interim}
        />
      </View>

      <View style={styles.gap}>
        <LiveSpeakers me={me} recording={recorder.speakerId === meId} onToggleRecord={toggleRecord} />
      </View>

      <View style={styles.gap}>
        <LiveRollLogger speakerName={me.name} onLog={(die, result) => addRoll(activeSession.id, meId, die, result)} />
      </View>

      {isDm ? (
        <View style={styles.modeRow}>
          <Pressable
            onPress={() => setNoteMode(false)}
            accessibilityRole="button"
            accessibilityState={{ selected: !noteMode }}
            style={[styles.modeChip, !noteMode && styles.modeChipOn]}
          >
            <Text style={[styles.modeText, !noteMode && styles.modeTextOn]}>Line</Text>
          </Pressable>
          <Pressable
            onPress={() => setNoteMode(true)}
            accessibilityRole="button"
            accessibilityState={{ selected: noteMode }}
            style={[styles.modeChip, noteMode && styles.modeChipOn]}
          >
            <Text style={[styles.modeText, noteMode && styles.modeTextOn]}>Focused note</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.composer, { marginBottom: 12 + insets.bottom }]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={submitDraft}
          placeholder={isDm && noteMode ? 'Write a note for the table' : `Type a line as ${me.name}`}
          placeholderTextColor={colors.muted}
          accessibilityLabel={isDm && noteMode ? 'Focused note' : 'Typed line'}
          style={styles.input}
          returnKeyType="send"
        />
        <Pressable
          onPress={submitDraft}
          disabled={!draft.trim()}
          accessibilityRole="button"
          accessibilityLabel="Send"
          accessibilityState={{ disabled: !draft.trim() }}
          style={({ pressed }) => [styles.send, !draft.trim() && styles.sendDisabled, pressed && draft.trim() && styles.pressed]}
        >
          <Text style={styles.sendText}>Send</Text>
        </Pressable>
      </View>

      <LiveEndDialog visible={endOpen} busy={ending} onCancel={() => setEndOpen(false)} onConfirm={endNow} />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  column: {
    flex: 1,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.ink,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 6,
  },
  statusActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  link: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.ink,
    textDecorationLine: 'underline',
  },
  endLink: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.hp,
    textDecorationLine: 'underline',
  },
  recBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: colors.hp,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 14,
    color: colors.cream,
    overflow: 'hidden',
    marginBottom: 6,
  },
  notice: {
    fontFamily: fonts.displayItalic,
    fontSize: 13,
    lineHeight: 17,
    color: colors.muted,
    marginBottom: 6,
  },
  errorBox: {
    borderWidth: 1,
    borderColor: colors.hp,
    borderRadius: radius.card,
    backgroundColor: 'rgba(125, 29, 29, 0.08)',
    padding: 10,
    gap: 8,
    marginBottom: 6,
  },
  errorText: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.hp,
  },
  errorActions: {
    flexDirection: 'row',
    gap: 8,
  },
  errorButton: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cardSolid,
  },
  errorButtonText: {
    fontFamily: fonts.display,
    fontSize: 14,
    lineHeight: 17,
    color: colors.ink,
  },
  empty: {
    fontFamily: fonts.displayItalic,
    fontSize: 14,
    color: colors.muted,
  },
  gap: {
    marginTop: 8,
  },
  thread: {
    flex: 1,
    marginTop: 8,
    minHeight: 120,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  modeChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  modeChipOn: {
    borderColor: colors.border,
    backgroundColor: colors.cardSolid,
  },
  modeText: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.6,
    color: colors.muted,
  },
  modeTextOn: {
    color: colors.ink,
  },
  composer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  input: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 19,
    color: colors.ink,
    backgroundColor: 'rgba(255, 252, 246, 0.85)',
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  send: {
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: '#1c2a17',
    backgroundColor: colors.green,
  },
  sendDisabled: {
    opacity: 0.45,
  },
  sendText: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.goldLight,
  },
  pressed: {
    opacity: 0.75,
  },
});
