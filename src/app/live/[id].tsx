import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddButton } from '../../components/AddButton';
import { LiveEndDialog } from '../../components/LiveEndDialog';
import { LivePinned } from '../../components/LivePinned';
import { LiveRollLogger } from '../../components/LiveRollLogger';
import { LiveSpeakers } from '../../components/LiveSpeakers';
import { LiveTimer } from '../../components/LiveTimer';
import { LiveTranscript, type TranscriptHandle } from '../../components/LiveTranscript';
import { PaperCard } from '../../components/PaperCard';
import { PaperScreen } from '../../components/PaperScreen';
import { useSpeechRecorder } from '../../components/useSpeechRecorder';
import { useCampaigns } from '../../data/campaignList';
import {
  addNote,
  addRoll,
  addSpeech,
  DM_SPEAKER_ID,
  endSession,
  localPlayerId,
  speakersFor,
  togglePinEntry,
  useActiveSession,
  useSessionEntries,
} from '../../data/sessionStore';
import { useCampaignSync } from '../../data/sessionSync';
import { colors, fonts, radius } from '../../theme';

export default function LiveSessionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; as?: string }>();
  const campaignId = params.id;
  const isDm = params.as === 'dm';
  const campaigns = useCampaigns();
  const item = campaigns.find(entry => entry.id === campaignId);
  const sync = useCampaignSync(item, isDm ? 'dm' : 'player', localPlayerId());
  const session = useActiveSession(campaignId);
  const entries = useSessionEntries(session?.id ?? null);
  const speakers = speakersFor(campaignId);
  const recorder = useSpeechRecorder();
  const transcriptRef = useRef<TranscriptHandle>(null);
  // Each device speaks as one person: the DM on the DM screen, the player's own character otherwise.
  const meId = isDm ? DM_SPEAKER_ID : localPlayerId();
  const [draft, setDraft] = useState('');
  const [noteMode, setNoteMode] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const [ending, setEnding] = useState(false);

  function leave() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/character' as never);
  }

  if (!item) {
    return (
      <PaperScreen kicker="Live session" title="Table not found" onBack={leave}>
        <PaperCard>
          <Text style={styles.body}>This table is no longer in your list.</Text>
        </PaperCard>
      </PaperScreen>
    );
  }

  if (!session) {
    return (
      <PaperScreen kicker={item.title} title="No live session" onBack={leave}>
        <PaperCard>
          <Text style={styles.body}>
            The table is not live right now. The transcript for the last session is in the archive.
          </Text>
          <AddButton label="Back to character" primary onPress={() => router.replace('/character' as never)} />
        </PaperCard>
      </PaperScreen>
    );
  }

  const activeSession = session;
  const me = speakers.find(speaker => speaker.id === meId) ?? speakers[0];
  const pinned = entries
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
    router.replace((isDm ? `/dm/${campaignId}` : '/character') as never);
  }

  return (
    <PaperScreen
      kicker={`${isDm ? 'Dungeon master' : 'At the table'} · ${item.title}`}
      title="Live session"
      onBack={leave}
      scroll={false}
      headerAction={
        isDm ? (
          <Pressable
            onPress={() => setEndOpen(true)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="End session"
          >
            <Text style={styles.endLink}>End session</Text>
          </Pressable>
        ) : null
      }
    >
      <KeyboardAvoidingView
        style={styles.column}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.statusRow}>
          <LiveTimer startedAt={activeSession.startedAt} />
          {recorder.speakerId ? (
            <View style={styles.recBadge} accessibilityLiveRegion="polite">
              <Text style={styles.recText}>
                ● Recording {speakers.find(speaker => speaker.id === recorder.speakerId)?.name ?? ''}
              </Text>
            </View>
          ) : null}
        </View>

        {sync.error ? <Text style={styles.notice}>Not connected to the table: {sync.error}</Text> : null}

        {!recorder.supported ? (
          <Text style={styles.notice}>{recorder.unsupportedReason}</Text>
        ) : null}

        {recorder.error ? (
          <View style={styles.errorBox} accessibilityLiveRegion="polite">
            <Text style={styles.errorText}>{recorder.error.message}</Text>
            <View style={styles.errorActions}>
              <Pressable
                onPress={() => recorder.start(recorder.error!.speakerId, activeSession.id)}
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
          <LivePinned
            entries={pinned}
            speakers={speakers}
            onOpen={entryId => transcriptRef.current?.scrollTo(entryId)}
          />
        </View>

        <View style={styles.thread}>
          <LiveTranscript
            ref={transcriptRef}
            entries={entries}
            speakers={speakers}
            isDm={isDm}
            onTogglePin={togglePinEntry}
            interim={recorder.interim}
          />
        </View>

        <View style={styles.gap}>
          <LiveSpeakers
            me={me}
            recording={recorder.speakerId === meId}
            onToggleRecord={toggleRecord}
          />
        </View>

        <View style={styles.gap}>
          <LiveRollLogger
            speakerName={me.name}
            onLog={(die, result) => addRoll(activeSession.id, meId, die, result)}
          />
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
              <Text style={[styles.modeText, noteMode && styles.modeTextOn]}>Pinned note</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={[styles.composer, { marginBottom: 12 + insets.bottom }]}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={submitDraft}
            placeholder={
              isDm && noteMode ? 'Write a note for the table' : `Type a line as ${me.name}`
            }
            placeholderTextColor={colors.muted}
            accessibilityLabel={isDm && noteMode ? 'Pinned note' : 'Typed line'}
            style={styles.input}
            returnKeyType="send"
          />
          <Pressable
            onPress={submitDraft}
            disabled={!draft.trim()}
            accessibilityRole="button"
            accessibilityLabel="Send"
            accessibilityState={{ disabled: !draft.trim() }}
            style={({ pressed }) => [
              styles.send,
              !draft.trim() && styles.sendDisabled,
              pressed && draft.trim() && styles.pressed,
            ]}
          >
            <Text style={styles.sendText}>Send</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <LiveEndDialog
        visible={endOpen}
        busy={ending}
        onCancel={() => setEndOpen(false)}
        onConfirm={endNow}
      />
    </PaperScreen>
  );
}

const styles = StyleSheet.create({
  column: {
    flex: 1,
    gap: 0,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.ink,
    marginBottom: 10,
  },
  endLink: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.hp,
    textDecorationLine: 'underline',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 6,
  },
  recBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: colors.hp,
    flexShrink: 1,
  },
  recText: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 14,
    color: colors.cream,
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
