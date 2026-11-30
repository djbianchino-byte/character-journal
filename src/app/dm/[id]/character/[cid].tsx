import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { BackstorySection } from '../../../../components/CampaignContent';
import { PaperCard } from '../../../../components/PaperCard';
import { PaperScreen } from '../../../../components/PaperScreen';
import { campaign } from '../../../../data/campaign';
import { useCampaigns } from '../../../../data/campaignList';
import { isRevealed, useDm, type DmEntity } from '../../../../data/dmStore';
import { colors, fonts } from '../../../../theme';

export default function DmCharacterScreen() {
  const router = useRouter();
  const { id, cid } = useLocalSearchParams<{ id: string; cid: string }>();
  const campaigns = useCampaigns();
  const dm = useDm(campaign.id);
  const table = campaigns.find(entry => entry.id === id);
  const player = campaign.roster.find(entry => entry.id === cid);

  function leave() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/' as never);
  }

  if (!table || !player || table.id !== campaign.id) {
    return (
      <PaperScreen kicker="Characters" title="Not found" onBack={leave}>
        <PaperCard>
          <Text style={{ fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: colors.ink }}>
            This character is not part of this table.
          </Text>
        </PaperCard>
      </PaperScreen>
    );
  }

  // Their pinned entries, shown by name and subhead. Each opens in the viewer's own journal.
  const pinned = (player.pinnedIds ?? [])
    .map(entryId => dm.entities.find(entry => entry.id === entryId))
    .filter((entry): entry is DmEntity => entry !== undefined && isRevealed(entry));

  return (
    <PaperScreen kicker={player.meta} title={player.name} onBack={leave}>
      {player.id === 'garyth' || !player.lore ? (
        player.id === 'garyth' ? (
          <BackstorySection />
        ) : (
          <PaperCard label="Backstory">
            <Text style={{ fontFamily: fonts.displayItalic, fontSize: 14, lineHeight: 19, color: colors.muted }}>
              {player.playedBy} has not shared a backstory yet.
            </Text>
          </PaperCard>
        )
      ) : (
        <>
          <PaperCard label="Appearance">
            <Text style={{ fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.ink }}>
              {player.lore.appearance}
            </Text>
          </PaperCard>

          <PaperCard label="Personality" style={{ marginTop: 12 }}>
            <Text style={{ fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.ink }}>
              {player.lore.personality}
            </Text>
          </PaperCard>

          <PaperCard label="Life events" style={{ marginTop: 12 }}>
            {player.lore.lifeEvents.map(event => (
              <Text key={event.title} style={{ fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.ink, marginBottom: 10 }}>
                <Text style={{ fontFamily: fonts.display, fontSize: 16, lineHeight: 19, color: colors.ink }}>
                  {event.title}
                  {'\n'}
                </Text>
                {event.body}
              </Text>
            ))}
          </PaperCard>

          {pinned.length > 0 ? (
            <PaperCard label="Pinned" style={{ marginTop: 12 }}>
              {pinned.map(entry => (
                <Pressable
                  key={entry.id}
                  onPress={() => router.push(`/journal/entry/${entry.id}` as never)}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${entry.title} in your journal`}
                  style={{ minHeight: 44, justifyContent: 'center', paddingVertical: 4 }}
                >
                  <Text style={{ fontFamily: fonts.display, fontSize: 17, lineHeight: 20, color: colors.ink }}>{entry.title}</Text>
                  {entry.subtitle ? (
                    <Text style={{ fontFamily: fonts.body, fontSize: 12, lineHeight: 16, color: colors.muted }}>{entry.subtitle}</Text>
                  ) : null}
                </Pressable>
              ))}
            </PaperCard>
          ) : null}
        </>
      )}
    </PaperScreen>
  );
}
