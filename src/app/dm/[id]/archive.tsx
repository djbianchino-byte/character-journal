import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDuration } from '../../../components/LiveTimer';
import { PaperCard } from '../../../components/PaperCard';
import { PaperScreen } from '../../../components/PaperScreen';
import { useCampaigns } from '../../../data/campaignList';
import { formatDay, sessionLength } from '../../../data/sessionDisplay';
import {
  deleteArchivedSession,
  useArchivedSessions,
  useSessionEntries,
  useSessionNumbers,
  type Session,
} from '../../../data/sessionStore';
import { colors, fonts } from '../../../theme';

export default function SessionArchiveScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campaigns = useCampaigns();
  const item = campaigns.find(entry => entry.id === id);
  const numbers = useSessionNumbers(id);
  const sessions = useArchivedSessions(id);
  const [confirming, setConfirming] = useState<string | null>(null);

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
        <PaperCard>
          {sessions.map((session, index) => (
            <ArchiveRow
              key={session.id}
              session={session}
              number={numbers.get(session.id) ?? 0}
              last={index === sessions.length - 1}
              confirming={confirming === session.id}
              onOpen={() => router.push(`/dm/${id}/archive/${session.id}` as never)}
              onAskDelete={() => setConfirming(session.id)}
              onCancelDelete={() => setConfirming(null)}
              onConfirmDelete={() => {
                deleteArchivedSession(session.id);
                setConfirming(null);
              }}
            />
          ))}
        </PaperCard>
      )}
    </PaperScreen>
  );
}

type RowProps = {
  session: Session;
  number: number;
  last: boolean;
  confirming: boolean;
  onOpen: () => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
};

function ArchiveRow({
  session,
  number,
  last,
  confirming,
  onOpen,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: RowProps) {
  const entries = useSessionEntries(session.id);

  return (
    <View style={[styles.row, !last && styles.divider]}>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Open session ${number}`}
        style={({ pressed }) => [styles.open, pressed && styles.pressed]}
      >
        <Text style={styles.title}>Session {number}</Text>
        <Text style={styles.meta} numberOfLines={1}>
          {formatDay(session.startedAt)} · {formatDuration(sessionLength(session))} · {entries.length} lines
        </Text>
      </Pressable>

      {confirming ? (
        <View style={styles.confirm}>
          <Pressable
            onPress={onConfirmDelete}
            accessibilityRole="button"
            accessibilityLabel={`Confirm delete session ${number}`}
            hitSlop={6}
          >
            <Text style={styles.danger}>Delete</Text>
          </Pressable>
          <Pressable onPress={onCancelDelete} accessibilityRole="button" accessibilityLabel="Cancel delete" hitSlop={6}>
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          onPress={onAskDelete}
          accessibilityRole="button"
          accessibilityLabel={`Delete session ${number}`}
          hitSlop={10}
          style={styles.remove}
        >
          <Text style={styles.removeText}>×</Text>
        </Pressable>
      )}
    </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
  },
  divider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
  },
  open: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 17,
    lineHeight: 20,
    color: colors.ink,
  },
  meta: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    lineHeight: 15,
    color: colors.muted,
  },
  remove: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    fontFamily: fonts.body,
    fontSize: 18,
    lineHeight: 20,
    color: colors.muted,
  },
  confirm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  danger: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.hp,
  },
  cancel: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.muted,
  },
  pressed: {
    opacity: 0.7,
  },
});
