import { useLocalSearchParams, useRouter } from 'expo-router';
import { Alert, Share, StyleSheet, Text } from 'react-native';

import { AddButton } from '../../../components/AddButton';
import { PaperCard } from '../../../components/PaperCard';
import { PaperScreen } from '../../../components/PaperScreen';
import { useCampaigns } from '../../../data/campaignList';
import { inviteLink } from '../../../data/links';
import { colors, fonts } from '../../../theme';

export default function DmSettingsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const campaigns = useCampaigns();
  const item = campaigns.find(entry => entry.id === id);

  function leave() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(`/dm/${id}` as never);
  }

  if (!item) {
    return (
      <PaperScreen kicker="Dungeon master" title="Settings" onBack={leave}>
        <PaperCard>
          <Text style={styles.body}>This table is no longer in your list.</Text>
        </PaperCard>
      </PaperScreen>
    );
  }

  const { code, title } = item;

  async function shareInvite() {
    const link = inviteLink(code);
    try {
      await Share.share({ message: `Join my campaign, ${title}, in Character Journal: ${link}` });
    } catch {
      Alert.alert('Invite link', link);
    }
  }

  return (
    <PaperScreen kicker={title} title="Settings" onBack={leave}>
      <PaperCard label="Invite code">
        <Text style={styles.code}>{code}</Text>
        <Text style={styles.body}>Players enter this code on the join screen, or open the invite link.</Text>
        <AddButton label="Share invite link" primary onPress={shareInvite} />
      </PaperCard>
    </PaperScreen>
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
});
