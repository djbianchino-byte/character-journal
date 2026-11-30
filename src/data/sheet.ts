import { useSessionState, savedIdentity, type Identity } from './sessionStore';
import { campaign } from './campaign';
import { character, type Character, type AbilityKey } from './character';
import {
  abilityKeys,
  abilityNames,
  classOf,
  derive,
  modifier,
  signed,
  speciesOf,
  type Creation,
} from './creation';
import { setAbilityScores } from './abilitiesStore';
import { updateProfile } from './profileStore';
import { replaceLore } from './loreStore';
import { resetBackstory } from './backstoryStore';

function initialsOf(name: string) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .map(word => word[0])
    .slice(0, 2)
    .join('');
  return letters.toUpperCase() || '?';
}

/**
 * The sheet a player sees. A character made in onboarding is shown from its choices.
 * Parts that are not built yet (journal, inventory, features) keep the example data.
 */
export function sheetFromIdentity(identity: Identity | null): Character {
  const creation: Creation | undefined = identity?.creation;
  if (!creation) {
    return character;
  }
  const numbers = derive(creation);
  const name = creation.name.trim() || 'Unnamed';
  const played = creation.playerName.trim() || 'You';
  const cls = classOf(creation);
  const spc = speciesOf(creation);

  return {
    ...character,
    name,
    subtitle: `${[spc?.name, cls?.name].filter(Boolean).join(' ')} · played by ${played}`,
    initials: initialsOf(name),
    level: 1,
    abilities: abilityKeys.map(key => ({
      key,
      label: abilityNames[key],
      mod: signed(modifier(numbers.scores[key])),
      score: numbers.scores[key],
    })),
    armorClass: numbers.ac,
    initiative: signed(numbers.initiative),
    hp: { current: numbers.hp, max: numbers.hp, temp: 0 },
    savingThrows: numbers.saves
      .filter(save => save.proficient)
      .map(save => ({ ability: save.ability, label: abilityNames[save.ability], value: signed(save.value) })),
    senses: {
      passivePerception: numbers.passivePerception,
      darkvision: numbers.darkvision ? `${numbers.darkvision} ft.` : 'None',
    },
    proficiencyBonus: signed(numbers.proficiencyBonus),
    skills: numbers.skills.map(skill => ({
      name: skill.name,
      ability: skill.ability,
      mod: signed(modifier(numbers.scores[skill.ability])),
      proficient: skill.proficient,
      bonus: signed(skill.value),
    })),
  };
}

/** The sheet for this device's character in the example campaign. */
export function useSheet(): Character {
  const current = useSessionState();
  return sheetFromIdentity(current.identities[campaign.id] ?? null);
}

/**
 * Copies a saved character into the header, profile and ability scores. Called on launch
 * and after a character is created, so those screens never show the example character by mistake.
 */
export function resetCharacterSheet() {
  const identity = savedIdentity(campaign.id);
  const sheet = sheetFromIdentity(identity);
  const scores = {} as Record<AbilityKey, number>;
  sheet.abilities.forEach(ability => {
    scores[ability.key] = ability.score;
  });
  setAbilityScores(scores);

  const creation = identity?.creation;
  if (!creation) {
    updateProfile({ name: sheet.name, level: sheet.level, initials: null });
    return;
  }
  updateProfile({
    name: sheet.name,
    ancestry: speciesOf(creation)?.name ?? 'Human',
    className: classOf(creation)?.name ?? 'Adventurer',
    level: 1,
    playedBy: creation.playerName.trim() || 'You',
    initials: sheet.initials,
    avatarUri: null,
  });

  // The example backstory belongs to Ser Garyth only. A new character starts from its own answers.
  replaceLore({
    physicalDescription: creation.appearance,
    age: '',
    height: '',
    weight: '',
    eyes: '',
    hair: '',
    skin: '',
    personalityTraits: creation.personality,
    ideals: '',
    flaws: '',
    earlyLife: '',
    theBlight: '',
  });
  const origin = creation.backstory.trim();
  resetBackstory(
    [],
    origin ? [{ id: 'box-origin', title: 'Backstory', body: origin }] : [],
  );
}
