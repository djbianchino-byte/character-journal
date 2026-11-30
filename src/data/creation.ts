/**
 * Character creation data (2024 PHB names and numbers only, no rules text).
 * Values are stored as ids and derived numbers are calculated from them, never saved.
 */

export const abilityKeys = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'] as const;
export type Ability = (typeof abilityKeys)[number];

export const abilityNames: Record<Ability, string> = {
  STR: 'Strength',
  DEX: 'Dexterity',
  CON: 'Constitution',
  INT: 'Intelligence',
  WIS: 'Wisdom',
  CHA: 'Charisma',
};

export type ClassDef = {
  id: string;
  name: string;
  hitDie: number;
  primary: string;
  saves: Ability[];
  skillCount: number;
  skills: string[];
};

const allSkills = [
  'Acrobatics', 'Animal Handling', 'Arcana', 'Athletics', 'Deception', 'History', 'Insight',
  'Intimidation', 'Investigation', 'Medicine', 'Nature', 'Perception', 'Performance',
  'Persuasion', 'Religion', 'Sleight of Hand', 'Stealth', 'Survival',
];

export const classes: ClassDef[] = [
  { id: 'barbarian', name: 'Barbarian', hitDie: 12, primary: 'STR', saves: ['STR', 'CON'], skillCount: 2, skills: ['Animal Handling', 'Athletics', 'Intimidation', 'Nature', 'Perception', 'Survival'] },
  { id: 'bard', name: 'Bard', hitDie: 8, primary: 'CHA', saves: ['DEX', 'CHA'], skillCount: 3, skills: allSkills },
  { id: 'cleric', name: 'Cleric', hitDie: 8, primary: 'WIS', saves: ['WIS', 'CHA'], skillCount: 2, skills: ['History', 'Insight', 'Medicine', 'Persuasion', 'Religion'] },
  { id: 'druid', name: 'Druid', hitDie: 8, primary: 'WIS', saves: ['INT', 'WIS'], skillCount: 2, skills: ['Arcana', 'Animal Handling', 'Insight', 'Medicine', 'Nature', 'Perception', 'Religion', 'Survival'] },
  { id: 'fighter', name: 'Fighter', hitDie: 10, primary: 'STR or DEX', saves: ['STR', 'CON'], skillCount: 2, skills: ['Acrobatics', 'Animal Handling', 'Athletics', 'History', 'Insight', 'Intimidation', 'Perception', 'Persuasion', 'Survival'] },
  { id: 'monk', name: 'Monk', hitDie: 8, primary: 'DEX and WIS', saves: ['STR', 'DEX'], skillCount: 2, skills: ['Acrobatics', 'Athletics', 'History', 'Insight', 'Religion', 'Stealth'] },
  { id: 'paladin', name: 'Paladin', hitDie: 10, primary: 'STR and CHA', saves: ['WIS', 'CHA'], skillCount: 2, skills: ['Athletics', 'Insight', 'Intimidation', 'Medicine', 'Persuasion', 'Religion'] },
  { id: 'ranger', name: 'Ranger', hitDie: 10, primary: 'DEX and WIS', saves: ['STR', 'DEX'], skillCount: 3, skills: ['Animal Handling', 'Athletics', 'Insight', 'Investigation', 'Nature', 'Perception', 'Stealth', 'Survival'] },
  { id: 'rogue', name: 'Rogue', hitDie: 8, primary: 'DEX', saves: ['DEX', 'INT'], skillCount: 4, skills: ['Acrobatics', 'Athletics', 'Deception', 'Insight', 'Intimidation', 'Investigation', 'Perception', 'Persuasion', 'Sleight of Hand', 'Stealth'] },
  { id: 'sorcerer', name: 'Sorcerer', hitDie: 6, primary: 'CHA', saves: ['CON', 'CHA'], skillCount: 2, skills: ['Arcana', 'Deception', 'Insight', 'Intimidation', 'Persuasion', 'Religion'] },
  { id: 'warlock', name: 'Warlock', hitDie: 8, primary: 'CHA', saves: ['WIS', 'CHA'], skillCount: 2, skills: ['Arcana', 'Deception', 'History', 'Intimidation', 'Investigation', 'Nature', 'Religion'] },
  { id: 'wizard', name: 'Wizard', hitDie: 6, primary: 'INT', saves: ['INT', 'WIS'], skillCount: 2, skills: ['Arcana', 'History', 'Insight', 'Investigation', 'Medicine', 'Nature', 'Religion'] },
];

export type SpeciesDef = {
  id: string;
  name: string;
  sizes: ('Small' | 'Medium')[];
  speed: number;
  darkvision: number | null;
  /** Label and options for the sub-choice, if the species has one. */
  subChoice?: { label: string; options: string[] };
};

export const species: SpeciesDef[] = [
  { id: 'aasimar', name: 'Aasimar', sizes: ['Medium', 'Small'], speed: 30, darkvision: 60 },
  {
    id: 'dragonborn', name: 'Dragonborn', sizes: ['Medium'], speed: 30, darkvision: 60,
    subChoice: { label: 'Draconic Ancestry', options: ['Black', 'Blue', 'Brass', 'Bronze', 'Copper', 'Gold', 'Green', 'Red', 'Silver', 'White'] },
  },
  { id: 'dwarf', name: 'Dwarf', sizes: ['Medium'], speed: 30, darkvision: 120 },
  {
    id: 'elf', name: 'Elf', sizes: ['Medium'], speed: 30, darkvision: 60,
    subChoice: { label: 'Lineage', options: ['Drow', 'High Elf', 'Wood Elf'] },
  },
  {
    id: 'gnome', name: 'Gnome', sizes: ['Small'], speed: 30, darkvision: 60,
    subChoice: { label: 'Lineage', options: ['Forest Gnome', 'Rock Gnome'] },
  },
  {
    id: 'goliath', name: 'Goliath', sizes: ['Medium'], speed: 35, darkvision: null,
    subChoice: { label: 'Giant Ancestry', options: ['Cloud', 'Fire', 'Frost', 'Hill', 'Stone', 'Storm'] },
  },
  { id: 'halfling', name: 'Halfling', sizes: ['Small'], speed: 30, darkvision: null },
  { id: 'human', name: 'Human', sizes: ['Medium', 'Small'], speed: 30, darkvision: null },
  { id: 'orc', name: 'Orc', sizes: ['Medium'], speed: 30, darkvision: 120 },
  {
    id: 'tiefling', name: 'Tiefling', sizes: ['Medium', 'Small'], speed: 30, darkvision: 60,
    subChoice: { label: 'Legacy', options: ['Abyssal', 'Chthonic', 'Infernal'] },
  },
];

export type BackgroundDef = {
  id: string;
  name: string;
  abilities: Ability[];
  skills: string[];
  tool: string;
};

export const backgrounds: BackgroundDef[] = [
  { id: 'acolyte', name: 'Acolyte', abilities: ['INT', 'WIS', 'CHA'], skills: ['Insight', 'Religion'], tool: "Calligrapher's Supplies" },
  { id: 'artisan', name: 'Artisan', abilities: ['STR', 'DEX', 'INT'], skills: ['Investigation', 'Persuasion'], tool: "One artisan's tool" },
  { id: 'charlatan', name: 'Charlatan', abilities: ['DEX', 'CON', 'CHA'], skills: ['Deception', 'Sleight of Hand'], tool: 'Forgery Kit' },
  { id: 'criminal', name: 'Criminal', abilities: ['DEX', 'CON', 'INT'], skills: ['Sleight of Hand', 'Stealth'], tool: "Thieves' Tools" },
  { id: 'entertainer', name: 'Entertainer', abilities: ['STR', 'DEX', 'CHA'], skills: ['Acrobatics', 'Performance'], tool: 'One musical instrument' },
  { id: 'farmer', name: 'Farmer', abilities: ['STR', 'CON', 'WIS'], skills: ['Animal Handling', 'Nature'], tool: "Carpenter's Tools" },
  { id: 'guard', name: 'Guard', abilities: ['STR', 'INT', 'WIS'], skills: ['Athletics', 'Perception'], tool: 'One gaming set' },
  { id: 'guide', name: 'Guide', abilities: ['DEX', 'CON', 'WIS'], skills: ['Stealth', 'Survival'], tool: "Cartographer's Tools" },
  { id: 'hermit', name: 'Hermit', abilities: ['CON', 'WIS', 'CHA'], skills: ['Medicine', 'Religion'], tool: 'Herbalism Kit' },
  { id: 'merchant', name: 'Merchant', abilities: ['CON', 'INT', 'CHA'], skills: ['Animal Handling', 'Persuasion'], tool: "Navigator's Tools" },
  { id: 'noble', name: 'Noble', abilities: ['STR', 'INT', 'CHA'], skills: ['History', 'Persuasion'], tool: 'One gaming set' },
  { id: 'sage', name: 'Sage', abilities: ['CON', 'INT', 'WIS'], skills: ['Arcana', 'History'], tool: "Calligrapher's Supplies" },
  { id: 'sailor', name: 'Sailor', abilities: ['STR', 'DEX', 'WIS'], skills: ['Acrobatics', 'Perception'], tool: "Navigator's Tools" },
  { id: 'scribe', name: 'Scribe', abilities: ['DEX', 'INT', 'WIS'], skills: ['Investigation', 'Perception'], tool: "Calligrapher's Supplies" },
  { id: 'soldier', name: 'Soldier', abilities: ['STR', 'DEX', 'CON'], skills: ['Athletics', 'Intimidation'], tool: 'One gaming set' },
  { id: 'wayfarer', name: 'Wayfarer', abilities: ['DEX', 'WIS', 'CHA'], skills: ['Insight', 'Stealth'], tool: "Thieves' Tools" },
];

export const alignments = [
  'Lawful Good', 'Neutral Good', 'Chaotic Good', 'Lawful Neutral', 'Neutral', 'Chaotic Neutral',
  'Lawful Evil', 'Neutral Evil', 'Chaotic Evil', 'Unaligned',
];

export const standardArray = [15, 14, 13, 12, 10, 8];
export const pointBudget = 27;
export const pointCost: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

/** The choices a player makes. Everything else is derived from these. */
export type Creation = {
  name: string;
  playerName: string;
  classId: string;
  speciesId: string;
  sizeChoice?: 'Small' | 'Medium';
  subChoice?: string;
  backgroundId: string;
  method: 'pointbuy' | 'standard';
  /** Base scores before background bonuses. */
  scores: Record<Ability, number>;
  /** Background bonus: +2 and +1 on two abilities, or +1 on each of the three listed. */
  bonusMode: 'two-one' | 'one-one-one';
  bonus: Partial<Record<Ability, number>>;
  classSkills: string[];
  alignment: string;
  appearance: string;
  personality: string;
  backstory: string;
};

export function modifier(score: number) {
  return Math.floor((score - 10) / 2);
}

export function signed(value: number) {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function classOf(creation: Creation) {
  return classes.find(entry => entry.id === creation.classId);
}

export function speciesOf(creation: Creation) {
  return species.find(entry => entry.id === creation.speciesId);
}

export function backgroundOf(creation: Creation) {
  return backgrounds.find(entry => entry.id === creation.backgroundId);
}

/** Final ability scores: base plus background bonus, capped at 20. */
export function finalScores(creation: Creation): Record<Ability, number> {
  const result = {} as Record<Ability, number>;
  abilityKeys.forEach(key => {
    result[key] = Math.min(20, creation.scores[key] + (creation.bonus[key] ?? 0));
  });
  return result;
}

/** Skills the character is proficient in: class picks plus the background's two. */
export function proficientSkills(creation: Creation) {
  const background = backgroundOf(creation);
  return new Set([...creation.classSkills, ...(background?.skills ?? [])]);
}

export const skillAbility: Record<string, Ability> = {
  Acrobatics: 'DEX', 'Animal Handling': 'WIS', Arcana: 'INT', Athletics: 'STR', Deception: 'CHA',
  History: 'INT', Insight: 'WIS', Intimidation: 'CHA', Investigation: 'INT', Medicine: 'WIS',
  Nature: 'INT', Perception: 'WIS', Performance: 'CHA', Persuasion: 'CHA', Religion: 'INT',
  'Sleight of Hand': 'DEX', Stealth: 'DEX', Survival: 'WIS',
};

/** Numbers shown on the review screen. Level 1 only. */
export function derive(creation: Creation) {
  const scores = finalScores(creation);
  const cls = classOf(creation);
  const spc = speciesOf(creation);
  const proficient = proficientSkills(creation);
  const proficiencyBonus = 2;

  const conMod = modifier(scores.CON);
  const dexMod = modifier(scores.DEX);
  const wisMod = modifier(scores.WIS);
  const hp = (cls?.hitDie ?? 8) + conMod;

  let ac = 10 + dexMod;
  if (cls?.id === 'barbarian') {
    ac = 10 + dexMod + conMod;
  } else if (cls?.id === 'monk') {
    ac = 10 + dexMod + wisMod;
  }

  const saves = abilityKeys.map(key => {
    const isProficient = cls?.saves.includes(key) ?? false;
    return { ability: key, value: modifier(scores[key]) + (isProficient ? proficiencyBonus : 0), proficient: isProficient };
  });

  const skills = Object.keys(skillAbility).map(name => {
    const ability = skillAbility[name];
    const isProficient = proficient.has(name);
    return { name, ability, value: modifier(scores[ability]) + (isProficient ? proficiencyBonus : 0), proficient: isProficient };
  });

  const perception = skills.find(entry => entry.name === 'Perception');
  const passivePerception = 10 + (perception?.value ?? wisMod);

  let speed = spc?.speed ?? 30;
  if (spc?.id === 'elf' && creation.subChoice === 'Wood Elf') {
    speed = 35;
  }

  return {
    scores,
    proficiencyBonus,
    hp,
    ac,
    initiative: dexMod,
    passivePerception,
    speed,
    darkvision: spc?.darkvision ?? null,
    saves,
    skills,
  };
}

/** A short line for the player list, built from the choices. */
export function characterSummary(creation: Creation) {
  const cls = classOf(creation);
  const spc = speciesOf(creation);
  return [spc?.name, cls?.name].filter(Boolean).join(' ');
}

/** Whether a creation has every required choice. Used to enable Next on each step. */
export function stepValid(step: 'name' | 'class' | 'species' | 'background' | 'abilities' | 'skills' | 'details', creation: Creation) {
  switch (step) {
    case 'name':
      return creation.name.trim().length >= 2;
    case 'class':
      return classOf(creation) !== undefined;
    case 'species': {
      const spc = speciesOf(creation);
      if (!spc) {
        return false;
      }
      if (spc.sizes.length > 1 && !creation.sizeChoice) {
        return false;
      }
      if (spc.subChoice && !creation.subChoice) {
        return false;
      }
      return true;
    }
    case 'background':
      return backgroundOf(creation) !== undefined;
    case 'abilities':
      return abilitiesComplete(creation);
    case 'skills': {
      const cls = classOf(creation);
      return cls !== undefined && creation.classSkills.length === cls.skillCount;
    }
    case 'details':
      return creation.alignment !== '';
  }
}

/** +2 and +1 on two of the background's abilities, or +1 on all three. */
export function bonusComplete(creation: Creation) {
  const background = backgroundOf(creation);
  if (!background) {
    return false;
  }
  const picked = (Object.entries(creation.bonus) as [Ability, number][]).filter(([, value]) => value > 0);
  const allListed = picked.every(([ability]) => background.abilities.includes(ability));
  if (creation.bonusMode === 'one-one-one') {
    return allListed && picked.length === 3 && picked.every(([, value]) => value === 1);
  }
  const values = picked.map(([, value]) => value).sort((a, b) => a - b);
  return allListed && picked.length === 2 && values[0] === 1 && values[1] === 2;
}

export function abilitiesComplete(creation: Creation) {
  if (!bonusComplete(creation)) {
    return false;
  }
  if (creation.method === 'standard') {
    const used = abilityKeys.map(key => creation.scores[key]).sort((a, b) => b - a);
    return used.join(',') === standardArray.join(',');
  }
  const spent = abilityKeys.reduce((sum, key) => sum + pointCost[creation.scores[key]], 0);
  return spent <= pointBudget;
}
