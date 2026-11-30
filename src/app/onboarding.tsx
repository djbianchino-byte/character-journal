import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { SmallButton } from '../components/AddButton';
import { PaperCard } from '../components/PaperCard';
import { PaperScreen } from '../components/PaperScreen';
import { addCampaign, useCampaigns } from '../data/campaignList';
import {
  abilityKeys,
  abilityNames,
  alignments,
  abilitiesComplete,
  backgroundOf,
  backgrounds,
  characterSummary,
  classOf,
  classes,
  derive,
  finalScores,
  modifier,
  pointBudget,
  pointCost,
  signed,
  skillAbility,
  species,
  speciesOf,
  standardArray,
  stepValid,
  type Ability,
  type Creation,
} from '../data/creation';
import { setIdentity } from '../data/sessionStore';
import { resetCharacterSheet } from '../data/sheet';
import { colors, fonts, radius } from '../theme';

const steps = [
  { key: 'name', title: 'Name' },
  { key: 'class', title: 'Class' },
  { key: 'species', title: 'Species' },
  { key: 'background', title: 'Background' },
  { key: 'abilities', title: 'Ability scores' },
  { key: 'skills', title: 'Skills' },
  { key: 'details', title: 'Alignment and details' },
  { key: 'review', title: 'Review' },
] as const;

const blank: Creation = {
  name: '',
  playerName: '',
  classId: '',
  speciesId: '',
  backgroundId: '',
  method: 'pointbuy',
  scores: { STR: 8, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 },
  bonusMode: 'two-one',
  bonus: {},
  classSkills: [],
  alignment: '',
  appearance: '',
  personality: '',
  backstory: '',
};

/**
 * Creates the player's character the first time they join a campaign. Each step has one job,
 * and the review shows the derived numbers before the character is saved.
 */
export default function OnboardingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string }>();
  const code = (typeof params.code === 'string' ? params.code : '').trim().toUpperCase();
  const campaigns = useCampaigns();
  const [index, setIndex] = useState(0);
  const [creation, setCreation] = useState<Creation>(blank);

  const step = steps[index];
  const valid = step.key === 'review' ? true : stepValid(step.key, creation);

  function update(patch: Partial<Creation>) {
    setCreation(current => ({ ...current, ...patch }));
  }

  function back() {
    if (index === 0) {
      if (router.canGoBack()) {
        router.back();
        return;
      }
      router.replace('/' as never);
      return;
    }
    setIndex(index - 1);
  }

  function create() {
    const campaignId = campaigns.find(entry => entry.code === code)?.id ?? code;
    addCampaign(code);
    const played = creation.playerName.trim() ? ` · played by ${creation.playerName.trim()}` : '';
    const background = backgroundOf(creation);
    setIdentity(campaignId, {
      characterId: `pc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: creation.name.trim(),
      meta: `${characterSummary(creation)}${background ? ` · ${background.name}` : ''}${played}`,
      creation,
    });
    resetCharacterSheet();
    router.dismissAll();
    router.replace('/character' as never);
  }

  return (
    <PaperScreen kicker={`Invite ${code} · Step ${index + 1} of ${steps.length}`} title={step.title} onBack={back}>
      {step.key === 'name' ? <NameStep creation={creation} update={update} /> : null}
      {step.key === 'class' ? <ClassStep creation={creation} update={update} /> : null}
      {step.key === 'species' ? <SpeciesStep creation={creation} update={update} /> : null}
      {step.key === 'background' ? (
        <BackgroundStep
          creation={creation}
          update={update}
        />
      ) : null}
      {step.key === 'abilities' ? <AbilitiesStep creation={creation} update={update} /> : null}
      {step.key === 'skills' ? <SkillsStep creation={creation} update={update} /> : null}
      {step.key === 'details' ? <DetailsStep creation={creation} update={update} /> : null}
      {step.key === 'review' ? <ReviewStep creation={creation} goTo={setIndex} /> : null}

      <View style={styles.navRow}>
        <SmallButton label="Back" onPress={back} />
        {step.key === 'review' ? (
          <SmallButton label="Create character" primary onPress={create} />
        ) : (
          <SmallButton label="Next" primary disabled={!valid} onPress={() => setIndex(index + 1)} />
        )}
      </View>
    </PaperScreen>
  );
}

type StepProps = {
  creation: Creation;
  update: (patch: Partial<Creation>) => void;
};

function NameStep({ creation, update }: StepProps) {
  return (
    <PaperCard label="Your character">
      <Field label="Character name" value={creation.name} onChangeText={name => update({ name })} placeholder="Ser Garyth" maxLength={40} />
      <Field label="Your name" value={creation.playerName} onChangeText={playerName => update({ playerName })} placeholder="How the table knows you" maxLength={24} />
    </PaperCard>
  );
}

function ClassStep({ creation, update }: StepProps) {
  return (
    <PaperCard label="Choose a class">
      {classes.map(cls => (
        <Choice
          key={cls.id}
          title={cls.name}
          detail={`Hit die d${cls.hitDie} · Primary ${cls.primary} · Saves ${cls.saves.join(', ')}`}
          selected={creation.classId === cls.id}
          onPress={() => update({ classId: cls.id, classSkills: [] })}
        />
      ))}
    </PaperCard>
  );
}

function SpeciesStep({ creation, update }: StepProps) {
  const selected = speciesOf(creation);
  return (
    <PaperCard label="Choose a species">
      {species.map(entry => (
        <Choice
          key={entry.id}
          title={entry.name}
          detail={`${entry.sizes.join(' or ')} · Speed ${entry.speed} ft${entry.darkvision ? ` · Darkvision ${entry.darkvision} ft` : ''}`}
          selected={creation.speciesId === entry.id}
          onPress={() => update({ speciesId: entry.id, sizeChoice: undefined, subChoice: undefined })}
        />
      ))}

      {selected && selected.sizes.length > 1 ? (
        <Options
          label="Size"
          options={selected.sizes}
          value={creation.sizeChoice}
          onPick={sizeChoice => update({ sizeChoice: sizeChoice as 'Small' | 'Medium' })}
        />
      ) : null}

      {selected?.subChoice ? (
        <Options
          label={selected.subChoice.label}
          options={selected.subChoice.options}
          value={creation.subChoice}
          onPick={subChoice => update({ subChoice })}
        />
      ) : null}
    </PaperCard>
  );
}

function BackgroundStep({ creation, update }: StepProps) {
  return (
    <PaperCard label="Choose a background">
      {backgrounds.map(entry => (
        <Choice
          key={entry.id}
          title={entry.name}
          detail={`Ability options ${entry.abilities.join(', ')} · Skills ${entry.skills.join(', ')}`}
          selected={creation.backgroundId === entry.id}
          onPress={() => update({ backgroundId: entry.id, bonus: {} })}
        />
      ))}
    </PaperCard>
  );
}

function AbilitiesStep({ creation, update }: StepProps) {
  const background = backgroundOf(creation);
  const spent = abilityKeys.reduce((sum, key) => sum + (pointCost[creation.scores[key]] ?? 0), 0);
  const final = finalScores(creation);

  function setMethod(method: Creation['method']) {
    update({
      method,
      scores: method === 'pointbuy'
        ? { STR: 8, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 }
        : { STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0 },
    });
  }

  function setScore(key: Ability, value: number) {
    update({ scores: { ...creation.scores, [key]: value } });
  }

  function assignStandard(key: Ability, value: number) {
    const scores = { ...creation.scores };
    abilityKeys.forEach(other => {
      if (scores[other] === value) {
        scores[other] = 0;
      }
    });
    scores[key] = value;
    update({ scores });
  }

  function setBonusMode(bonusMode: Creation['bonusMode']) {
    const bonus: Creation['bonus'] = {};
    if (bonusMode === 'one-one-one' && background) {
      background.abilities.forEach(key => {
        bonus[key] = 1;
      });
    }
    update({ bonusMode, bonus });
  }

  function toggleBonus(key: Ability) {
    if (!background) {
      return;
    }
    if (creation.bonusMode === 'one-one-one') {
      return;
    }
    const bonus = { ...creation.bonus };
    if (bonus[key]) {
      delete bonus[key];
      update({ bonus });
      return;
    }
    const values = Object.values(bonus);
    if (!values.includes(2)) {
      bonus[key] = 2;
    } else if (!values.includes(1)) {
      bonus[key] = 1;
    }
    update({ bonus });
  }

  return (
    <View style={styles.stack}>
      <PaperCard label="Score method">
        <View style={styles.row}>
          <SmallButton label="Point buy" primary={creation.method === 'pointbuy'} onPress={() => setMethod('pointbuy')} />
          <SmallButton label="Standard array" primary={creation.method === 'standard'} onPress={() => setMethod('standard')} />
        </View>
        {creation.method === 'pointbuy' ? (
          <Text style={styles.note}>{pointBudget - spent} of {pointBudget} points left. Scores range 8 to 15 before bonuses.</Text>
        ) : (
          <Text style={styles.note}>Assign each value once: {standardArray.join(', ')}.</Text>
        )}
      </PaperCard>

      <PaperCard label="Base scores">
        {abilityKeys.map(key => (
          <View key={key} style={styles.scoreRow}>
            <View style={styles.scoreName}>
              <Text style={styles.abilityName}>{abilityNames[key]}</Text>
              <Text style={styles.abilityMod}>
                {final[key]} ({signed(modifier(final[key]))})
              </Text>
            </View>
            {creation.method === 'pointbuy' ? (
              <View style={styles.stepper}>
                <SmallButton label="−" accessibilityLabel={`Lower ${abilityNames[key]}`} disabled={creation.scores[key] <= 8} onPress={() => setScore(key, creation.scores[key] - 1)} />
                <Text style={styles.stepperValue}>{creation.scores[key]}</Text>
                <SmallButton
                  label="+"
                  accessibilityLabel={`Raise ${abilityNames[key]}`}
                  disabled={creation.scores[key] >= 15 || spent - (pointCost[creation.scores[key]] ?? 0) + (pointCost[creation.scores[key] + 1] ?? 99) > pointBudget}
                  onPress={() => setScore(key, creation.scores[key] + 1)}
                />
              </View>
            ) : (
              <View style={styles.chips}>
                {standardArray.map(value => (
                  <Chip
                    key={value}
                    label={String(value)}
                    selected={creation.scores[key] === value}
                    onPress={() => assignStandard(key, value)}
                  />
                ))}
              </View>
            )}
          </View>
        ))}
      </PaperCard>

      {background ? (
        <PaperCard label={`Background bonus · ${background.name}`}>
          <View style={styles.row}>
            <SmallButton label="+2 and +1" primary={creation.bonusMode === 'two-one'} onPress={() => setBonusMode('two-one')} />
            <SmallButton label="+1 on all three" primary={creation.bonusMode === 'one-one-one'} onPress={() => setBonusMode('one-one-one')} />
          </View>
          <Text style={styles.note}>
            {creation.bonusMode === 'two-one'
              ? 'Tap an ability to add +2, then another for +1. Tap again to remove it.'
              : 'Each of the three abilities gets +1.'}
          </Text>
          <View style={styles.chips}>
            {background.abilities.map(key => (
              <Chip
                key={key}
                label={`${abilityNames[key]} ${creation.bonus[key] ? `+${creation.bonus[key]}` : ''}`.trim()}
                selected={Boolean(creation.bonus[key])}
                onPress={() => toggleBonus(key)}
              />
            ))}
          </View>
        </PaperCard>
      ) : (
        <Text style={styles.note}>Choose a background first to add its ability bonus.</Text>
      )}
    </View>
  );
}

function SkillsStep({ creation, update }: StepProps) {
  const cls = classOf(creation);
  const background = backgroundOf(creation);
  if (!cls) {
    return <Text style={styles.note}>Choose a class first.</Text>;
  }
  const granted = background?.skills ?? [];
  const options = cls.skills.filter(name => !granted.includes(name));

  function toggle(name: string) {
    if (creation.classSkills.includes(name)) {
      update({ classSkills: creation.classSkills.filter(entry => entry !== name) });
      return;
    }
    if (creation.classSkills.length >= (cls?.skillCount ?? 0)) {
      return;
    }
    update({ classSkills: [...creation.classSkills, name] });
  }

  return (
    <View style={styles.stack}>
      <PaperCard label="From your background">
        <Text style={styles.body}>{granted.join(' and ') || 'No skills granted.'}</Text>
      </PaperCard>
      <PaperCard label={`Choose ${cls.skillCount} · ${creation.classSkills.length} chosen`}>
        <View style={styles.chips}>
          {options.map(name => (
            <Chip
              key={name}
              label={`${name} (${skillAbility[name]})`}
              selected={creation.classSkills.includes(name)}
              onPress={() => toggle(name)}
            />
          ))}
        </View>
      </PaperCard>
    </View>
  );
}

function DetailsStep({ creation, update }: StepProps) {
  return (
    <View style={styles.stack}>
      <PaperCard label="Alignment">
        <View style={styles.chips}>
          {alignments.map(entry => (
            <Chip key={entry} label={entry} selected={creation.alignment === entry} onPress={() => update({ alignment: entry })} />
          ))}
        </View>
      </PaperCard>
      <PaperCard label="About your character">
        <Field label="Appearance" value={creation.appearance} onChangeText={appearance => update({ appearance })} placeholder="Optional" maxLength={200} multiline />
        <Field label="Personality" value={creation.personality} onChangeText={personality => update({ personality })} placeholder="Optional" maxLength={200} multiline />
        <Field label="Backstory" value={creation.backstory} onChangeText={backstory => update({ backstory })} placeholder="Optional. Shown on your character page later." maxLength={600} multiline />
      </PaperCard>
    </View>
  );
}

function ReviewStep({ creation, goTo }: { creation: Creation; goTo: (index: number) => void }) {
  const cls = classOf(creation);
  const spc = speciesOf(creation);
  const background = backgroundOf(creation);
  const numbers = derive(creation);
  const complete = stepValid('name', creation) && stepValid('class', creation) && stepValid('species', creation)
    && stepValid('background', creation) && abilitiesComplete(creation) && stepValid('skills', creation)
    && stepValid('details', creation);

  return (
    <View style={styles.stack}>
      <PaperCard label={creation.name.trim() || 'Unnamed'}>
        <Text style={styles.body}>{characterSummary(creation) || 'Choose a species and class'}{background ? ` · ${background.name}` : ''}</Text>
        <Text style={styles.note}>Level 1 · Proficiency {signed(numbers.proficiencyBonus)} · Alignment {creation.alignment || 'not chosen'}</Text>
        <View style={styles.row}>
          <SmallButton label="Edit name" onPress={() => goTo(0)} />
          <SmallButton label="Edit class" onPress={() => goTo(1)} />
          <SmallButton label="Edit species" onPress={() => goTo(2)} />
          <SmallButton label="Edit background" onPress={() => goTo(3)} />
        </View>
      </PaperCard>

      <PaperCard label="Vital numbers">
        <Stat label="Hit points" value={String(numbers.hp)} />
        <Stat label="Armor class" value={String(numbers.ac)} />
        <Stat label="Initiative" value={signed(numbers.initiative)} />
        <Stat label="Speed" value={`${numbers.speed} ft`} />
        <Stat label="Passive Perception" value={String(numbers.passivePerception)} />
        <Stat label="Darkvision" value={numbers.darkvision ? `${numbers.darkvision} ft` : 'None'} />
        <View style={styles.row}>
          <SmallButton label="Edit scores" onPress={() => goTo(4)} />
          <SmallButton label="Edit skills" onPress={() => goTo(5)} />
        </View>
      </PaperCard>

      <PaperCard label="Ability scores">
        {abilityKeys.map(key => (
          <Stat
            key={key}
            label={`${abilityNames[key]}${cls?.saves.includes(key) ? ' · save proficient' : ''}`}
            value={`${numbers.scores[key]} (${signed(modifier(numbers.scores[key]))})`}
          />
        ))}
      </PaperCard>

      <PaperCard label="Skills">
        {numbers.skills.filter(skill => skill.proficient).map(skill => (
          <Stat key={skill.name} label={skill.name} value={signed(skill.value)} />
        ))}
        {complete ? null : <Text style={styles.note}>Some choices are still missing. Go back and finish them.</Text>}
      </PaperCard>

      <PaperCard label="Details">
        <Stat label="Alignment" value={creation.alignment || 'Not chosen'} />
        <Stat label="Size" value={creation.sizeChoice ?? spc?.sizes[0] ?? '—'} />
        {creation.subChoice ? <Stat label={spc?.subChoice?.label ?? 'Choice'} value={creation.subChoice} /> : null}
        <View style={styles.row}>
          <SmallButton label="Edit details" onPress={() => goTo(6)} />
        </View>
      </PaperCard>
    </View>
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

type ChoiceProps = {
  title: string;
  detail?: string;
  selected: boolean;
  onPress: () => void;
};

function Choice({ title, detail, selected, onPress }: ChoiceProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.choice, selected && styles.choiceOn, pressed && styles.pressed]}
    >
      <View style={styles.choiceBody}>
        <Text style={styles.choiceTitle}>{title}</Text>
        {detail ? <Text style={styles.choiceDetail}>{detail}</Text> : null}
      </View>
      {selected ? <Text style={styles.tick}>✓</Text> : null}
    </Pressable>
  );
}

function Options({ label, options, value, onPick }: { label: string; options: readonly string[]; value?: string; onPick: (value: string) => void }) {
  return (
    <View style={styles.optionsBlock}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips}>
        {options.map(option => (
          <Chip key={option} label={option} selected={value === option} onPress={() => onPick(option)} />
        ))}
      </View>
    </View>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      hitSlop={4}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 12,
  },
  field: {
    gap: 4,
    marginBottom: 10,
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  input: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 20,
    color: colors.ink,
    backgroundColor: colors.inputBg,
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
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: radius.card,
    backgroundColor: colors.card,
  },
  choiceOn: {
    borderColor: colors.border,
    backgroundColor: colors.cardSolid,
  },
  choiceBody: {
    flex: 1,
    gap: 2,
  },
  choiceTitle: {
    fontFamily: fonts.display,
    fontSize: 18,
    lineHeight: 21,
    color: colors.ink,
  },
  choiceDetail: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    lineHeight: 15,
    color: colors.muted,
  },
  tick: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: colors.green,
  },
  optionsBlock: {
    gap: 6,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.card,
  },
  chipOn: {
    borderColor: colors.greenDeep,
    backgroundColor: colors.green,
  },
  chipText: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 16,
    color: colors.ink,
  },
  chipTextOn: {
    color: colors.goldLight,
  },
  note: {
    fontFamily: fonts.displayItalic,
    fontSize: 13,
    lineHeight: 17,
    color: colors.muted,
    marginTop: 6,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 19,
    color: colors.ink,
  },
  scoreRow: {
    gap: 6,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
  },
  scoreName: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  abilityName: {
    fontFamily: fonts.display,
    fontSize: 17,
    lineHeight: 20,
    color: colors.ink,
  },
  abilityMod: {
    fontFamily: fonts.numeral,
    fontSize: 15,
    lineHeight: 18,
    color: colors.ink,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepperValue: {
    fontFamily: fonts.numeral,
    fontSize: 18,
    lineHeight: 22,
    minWidth: 28,
    textAlign: 'center',
    color: colors.ink,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    paddingVertical: 4,
    gap: 10,
  },
  statLabel: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: 18,
    color: colors.inkSoft,
  },
  statValue: {
    fontFamily: fonts.numeral,
    fontSize: 15,
    lineHeight: 18,
    color: colors.ink,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 14,
  },
  pressed: {
    opacity: 0.75,
  },
});
