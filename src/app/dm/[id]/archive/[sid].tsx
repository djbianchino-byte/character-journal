import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { LivePinned } from '../../../../components/LivePinned';
import { formatClock, formatDuration } from '../../../../components/LiveTimer';
import { LiveTranscript, type TranscriptHandle } from '../../../../components/LiveTranscript';
import { PaperCard } from '../../../../components/PaperCard';
import { PaperScreen } from '../../../../components/PaperScreen';
import { useCampaigns } from '../../../../data/campaignList';
import { useDm } from '../../../../data/dmStore';
import { formatDay, sessionLength } from '../../../../data/sessionDisplay';
import {
  speakersFor,
  useArchivedSessions,
  useSessionEntries,
} from '../../../../data/sessionStore';
import { colors, fonts } from '../../../../theme';

export default function ArchivedSessionScreen() {
  const router = useRouter();
  const { id, sid } = useLocalSearchParams<{ id: string; sid: string }>();
  const campaigns = useCampaigns();
  const item = campaigns.find(entry => entry.id === id);
  const dm = useDm(id);
  const sessions = useArchivedSessions(id);
  const session = sessions.find(entry => entry.id === sid);
  const entries = useSessionEntries(session?.id ?? null);
  const transcriptRef = useRef<TranscriptHandle>(null);

  function leave() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(`/dm/${id}/archive` as never);
  }

  if (!item || !session) {
    return (
      <PaperScreen kicker="Dungeon master" title="Session not found" onBack={leave}>
        <PaperCard>
          <Text style={styles.body}>This session is not in the archive.</Text>
        </PaperCard>
      </PaperScreen>
    );
  }

  const number = dm.sessionsHeld + (sessions.length - sessions.indexOf(session));
  const speakers = speakersFor(id);
  const pinned = entries
    .filter(entry => entry.isPinned)
    .sort((a, b) => (a.pinnedAt ?? 0) - (b.pinnedAt ?? 0));

  return (
    <PaperScreen kicker={`Session ${number} · ${item.title}`} title={formatDay(session.startedAt)} onBack={leave} scroll={false}>
      <View style={styles.column}>
        <Text style={styles.summary}>
          Ran {formatDuration(sessionLength(session))} · {formatClock(session.startedAt)} to{' '}
          {formatClock(session.endedAt ?? session.startedAt)} · {entries.length} entries
        </Text>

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
            isDm={false}
            onTogglePin={() => undefined}
          />
        </View>
      </View>
    </PaperScreen>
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
  summary: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.muted,
    marginBottom: 6,
  },
  gap: {
    marginTop: 8,
  },
  thread: {
    flex: 1,
    marginTop: 8,
    minHeight: 120,
  },
});
