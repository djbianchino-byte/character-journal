import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PaperCard } from '../components/PaperCard';
import { PaperScreen } from '../components/PaperScreen';
import { addCampaign, useCampaigns } from '../data/campaignList';
import { setIdentity } from '../data/sessionStore';
import { colors, fonts, radius } from '../theme';

/** Creates the player's character after they enter an invite code. The table learns it when they join. */
export default function OnboardingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string }>();
  const code = (typeof params.code === 'string' ? params.code : '').trim().toUpperCase();
  const campaigns = useCampaigns();
  const [name, setName] = useState('');
  const [race, setRace] = useState('');
  const [characterClass, setCharacterClass] = useState('');
  const [player, setPlayer] = useState('');
  const [backstory, setBackstory] = useState('');

  const canCreate = name.trim().length >= 2 && characterClass.trim().length >= 2;

  function leave() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/' as never);
  }

  function create() {
    if (!canCreate) {
      return;
    }
    addCampaign(code);
    const campaignId = campaigns.find(entry => entry.code === code)?.id ?? code;
    const details = [race.trim(), characterClass.trim()].filter(Boolean).join(' ');
    const played = player.trim() ? ` · played by ${player.trim()}` : '';
    setIdentity(campaignId, {
      characterId: `pc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      meta: `${details}${played}`,
    });
    router.dismissAll();
    router.replace('/character' as never);
  }

  return (
    <PaperScreen kicker={`Invite ${code}`} title="Create your character" onBack={leave}>
      <PaperCard label="Your character">
        <Field label="Character name" value={name} onChangeText={setName} placeholder="Ser Garyth" maxLength={40} />
        <Field label="Race" value={race} onChangeText={setRace} placeholder="Human" maxLength={24} />
        <Field label="Class" value={characterClass} onChangeText={setCharacterClass} placeholder="Paladin" maxLength={24} />
        <Field label="Your name" value={player} onChangeText={setPlayer} placeholder="How the table knows you" maxLength={24} />
        <Field
          label="A line of backstory"
          value={backstory}
          onChangeText={setBackstory}
          placeholder="Optional. Shown on your character page later."
          maxLength={160}
          multiline
        />

        <Pressable
          onPress={create}
          disabled={!canCreate}
          accessibilityRole="button"
          accessibilityLabel="Join the table"
          accessibilityState={{ disabled: !canCreate }}
          style={({ pressed }) => [styles.join, !canCreate && styles.disabled, pressed && canCreate && styles.pressed]}
        >
          <Text style={styles.joinText}>Join the table</Text>
        </Pressable>
        {!canCreate ? <Text style={styles.hint}>Give your character a name and a class to continue.</Text> : null}
      </PaperCard>
    </PaperScreen>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  maxLength: number;
  multiline?: boolean;
};

function Field({ label, value, onChangeText, placeholder, maxLength, multiline }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        maxLength={maxLength}
        multiline={multiline}
        accessibilityLabel={label}
        style={[styles.input, multiline && styles.inputMultiline]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 4,
    marginBottom: 10,
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 9.5,
    lineHeight: 12,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  input: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 20,
    color: colors.ink,
    backgroundColor: 'rgba(255, 252, 246, 0.85)',
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  join: {
    height: 46,
    marginTop: 6,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: '#1c2a17',
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinText: {
    fontFamily: fonts.display,
    fontSize: 18,
    lineHeight: 21,
    color: colors.goldLight,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.8,
  },
  hint: {
    marginTop: 8,
    fontFamily: fonts.displayItalic,
    fontSize: 13,
    lineHeight: 17,
    color: colors.muted,
    textAlign: 'center',
  },
});
