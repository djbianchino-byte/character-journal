import { useLocalSearchParams, useRouter } from 'expo-router';

import { LiveSession } from '../../components/LiveSession';
import { PaperCard } from '../../components/PaperCard';
import { PaperScreen } from '../../components/PaperScreen';
import { Text } from 'react-native';
import { useCampaigns } from '../../data/campaignList';
import { useCampaignSync } from '../../data/sessionSync';
import { identityFor } from '../../data/sessionStore';

/** The running session. The DM opens it from the DM screen; players from the floating tabletop button. */
export default function LiveSessionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string; as?: string }>();
  const campaignId = params.id;
  const isDm = params.as === 'dm';
  const campaigns = useCampaigns();
  const item = campaigns.find(entry => entry.id === campaignId);
  const sync = useCampaignSync(item, isDm ? 'dm' : 'player', identityFor(campaignId));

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
          <Text>This table is no longer in your list.</Text>
        </PaperCard>
      </PaperScreen>
    );
  }

  return (
    <PaperScreen
      kicker={`${isDm ? 'Dungeon master' : 'At the table'} · ${item.title}`}
      title="Live session"
      onBack={leave}
      scroll={false}
    >
      <LiveSession
        campaignId={campaignId}
        isDm={isDm}
        loading={!sync.ready && !sync.error}
        onOpenLore={isDm ? () => router.push(`/dm/${campaignId}` as never) : undefined}
        onEnded={() => router.replace((isDm ? `/dm/${campaignId}` : '/character') as never)}
      />
    </PaperScreen>
  );
}
