import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Text } from 'react-native';

import { LiveSession } from '../../components/LiveSession';
import { PaperCard } from '../../components/PaperCard';
import { PaperScreen } from '../../components/PaperScreen';
import { useCampaigns } from '../../data/campaignList';
import { useCampaignSync } from '../../data/sessionSync';
import { identityFor } from '../../data/sessionStore';

/** The DM's live session. Players run their session from their character screen. */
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
    router.replace('/' as never);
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

  if (!isDm) {
    return <Redirect href={'/character' as never} />;
  }

  return (
    <PaperScreen kicker={`Dungeon master · ${item.title}`} title="Live session" onBack={leave} scroll={false}>
      <LiveSession
        campaignId={campaignId}
        isDm
        syncError={sync.error}
        onOpenLore={() => router.push(`/dm/${campaignId}` as never)}
        onEnded={() => router.replace(`/dm/${campaignId}` as never)}
      />
    </PaperScreen>
  );
}
