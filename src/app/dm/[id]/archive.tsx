import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDuration } from '../../../components/LiveTimer';
import { PaperCard } from '../../../components/PaperCard';
import { PaperScreen } from '../../../components/PaperScreen';
import { useCampaigns } from '../../../data/campaignList';
import { useDm } from '../../../data/dmStore';
import { formatDay, sessionLength } from '../../../data/sessionDisplay';
import { useArchivedSessions, useSessionEntries, type Session } from '../../../data/sessionStore';
import { colors, fonts } from '../../../theme';

export default function SessionArchiveScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campaigns = useCampaigns();
  const item = campaigns.find(entry => entry.id === id);
  const dm = useDm(id);
  const sessions = useArchivedSessions(id);

  function leave() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(`/dm/${id}` as never);
  }

  if (!item) {
    return (
      <PaperScreen kicker="Dungeon master" title="Session archive" onBack={leave}>
        <PaperCard>
          <Text style={styles.body}>This table is no longer in your list.</Text>
        </PaperCard>
      </PaperScreen>
    );
  }

  return (
    <PaperScreen kicker={item.title} title="Session archive" onBack={leave}>
      {sessions.length === 0 ? (
        <PaperCard>
          <Text style={styles.body}>
            No sessions have been archived yet. When you end a live session, its transcript is saved here.
          </Text>
        </PaperCard>
      ) : (
        sessions.map((session, index) => (
          <ArchiveRow
            key={session.id}
            session={session}
            number={dm.sessionsHeld + (sessions.length - index)}
            onOpen={() => router.push(`/dm/${id}/archive/${session.id}` as never)}
          />
        ))
      )}
    </PaperScreen>
  );
}

type RowProps = {
  session: Session;
  number: number;
  onOpen: () => void;
};

function ArchiveRow({ session, number, onOpen }: RowProps) {
  const entries = useSessionEntries(session.id);
  const rolls = entries.filter(entry => entry.type === 'roll').length;
  const pinned = entries.filter(entry => entry.isPinned).length;

  return (
    <PaperCard>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Open session ${number}`}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.rowHead}>
          <Text style={styles.rowTitle}>Session {number}</Text>
          <Text style={styles.chevron}>›</Text>
        </View>
        <Text style={styles.meta}>
          {formatDay(session.startedAt)} · {formatDuration(sessionLength(session))}
        </Text>
        <Text style={styles.meta}>
          {entries.length} entries · {rolls} rolls · {pinned} pinned
        </Text>
      </Pressable>
    </PaperCard>
  );
}

const styles = StyleSheet.create({
  body: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.ink,
  },
  row: {
    gap: 4,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 25,
    color: colors.ink,
  },
  chevron: {
    fontFamily: fonts.display,
    fontSize: 19,
    color: colors.ink,
  },
  meta: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.muted,
  },
  pressed: {
    opacity: 0.7,
  },
});
