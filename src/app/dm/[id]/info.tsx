import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Share, StyleSheet, Text, View } from 'react-native';

import { AddButton } from '../../../components/AddButton';
import { InfoRow, PaperCard } from '../../../components/PaperCard';
import { PaperScreen } from '../../../components/PaperScreen';
import { campaign } from '../../../data/campaign';
import { nextSessionLine, useCampaigns } from '../../../data/campaignList';
import { useDm } from '../../../data/dmStore';
import { inviteLink } from '../../../data/links';
import { colors, fonts } from '../../../theme';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDate(iso: string) {
  const date = new Date(iso);
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export default function CampaignInfoScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campaigns = useCampaigns();
  const item = campaigns.find(entry => entry.id === id);
  const dm = useDm(id);

  function leave() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(`/dm/${id}` as never);
  }

  if (!item) {
    return (
      <PaperScreen kicker="Dungeon master" title="Campaign info" onBack={leave}>
        <PaperCard>
          <Text style={styles.body}>This table is no longer in your list.</Text>
        </PaperCard>
      </PaperScreen>
    );
  }

  const { code, title, createdAt, nextSession } = item;

  async function shareInvite() {
    const link = inviteLink(code);
    try {
      await Share.share({ message: `Join my campaign, ${title}, in Character Journal: ${link}` });
    } catch {
      Alert.alert('Invite link', link);
    }
  }

  // The sample party belongs to The Ashen Crown only.
  const players = item.id === campaign.id ? campaign.roster : [];
  const count = (kind: 'location' | 'character' | 'event' | 'item') =>
    dm.entities.filter(entry => entry.kind === kind).length;
  const pinnedCount = dm.entities.filter(entry => entry.pinned).length;
  const playerWritten = dm.entities.filter(entry => entry.author === 'player').length;

  return (
    <PaperScreen kicker={title} title="Campaign info" onBack={leave}>
      <PaperCard label="Invite players">
        <Text style={styles.code}>{code}</Text>
        <Text style={styles.body}>Players enter this code on the join screen, or open the invite link.</Text>
        <AddButton label="Share invite link" primary onPress={shareInvite} />
      </PaperCard>

      <PaperCard label={`Current players · ${players.length || item.playerCount}`}>
        {players.length === 0 ? (
          <Text style={styles.body}>No players have joined yet.</Text>
        ) : (
          players.map((player, index) => (
            <View key={player.id} style={[styles.player, index === players.length - 1 && styles.playerLast]}>
              <Text style={styles.playerName}>{player.name}</Text>
              <Text style={styles.playerMeta}>{player.meta}</Text>
            </View>
          ))
        )}
      </PaperCard>

      <PaperCard>
        <View style={styles.stats}>
          <Stat label="Sessions held" value={String(dm.sessionsHeld)} large />
          <View style={styles.divider} />
          <Stat label="Created" value={formatDate(createdAt)} />
        </View>
      </PaperCard>

      <PaperCard label="Written">
        <View style={styles.grid}>
          <Stat label="Locations" value={String(count('location'))} cell />
          <Stat label="Characters" value={String(count('character'))} cell />
          <Stat label="Events" value={String(count('event'))} cell />
          <Stat label="Objects" value={String(count('item'))} cell />
        </View>
      </PaperCard>

      <PaperCard label="Details">
        <InfoRow label="Next session" value={nextSessionLine(nextSession)} />
        <InfoRow label="Pinned to players" value={String(pinnedCount)} />
        <InfoRow label="Written by players" value={String(playerWritten)} />
        <InfoRow label="Session" value={dm.live ? 'Live now' : 'Not running'} last />
      </PaperCard>
    </PaperScreen>
  );
}

type StatProps = {
  label: string;
  value: string;
  large?: boolean;
  /** Fixed half-width cell inside a two-column grid. */
  cell?: boolean;
};

function Stat({ label, value, large = false, cell = false }: StatProps) {
  return (
    <View style={[styles.stat, cell && styles.cell]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, large && styles.statValueLarge]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  code: {
    fontFamily: fonts.numeral,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: 4,
    color: colors.ink,
    marginBottom: 6,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.ink,
    marginBottom: 10,
  },
  player: {
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
  },
  playerLast: {
    borderBottomWidth: 0,
  },
  playerName: {
    fontFamily: fonts.display,
    fontSize: 19,
    lineHeight: 22,
    color: colors.ink,
  },
  playerMeta: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: colors.muted,
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    alignSelf: 'stretch',
    backgroundColor: colors.borderSoft,
    marginHorizontal: 12,
  },
  stat: {
    flex: 1,
    gap: 2,
  },
  cell: {
    flex: 0,
    width: '47%',
  },
  statLabel: {
    fontFamily: fonts.body,
    fontSize: 9.5,
    lineHeight: 12,
    letterSpacing: 1.3,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  statValue: {
    fontFamily: fonts.numeral,
    fontSize: 20,
    lineHeight: 24,
    color: colors.ink,
  },
  statValueLarge: {
    fontSize: 34,
    lineHeight: 38,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 12,
    columnGap: 8,
  },
});
