import { type Entry } from './sessionStore';

/** Short label for an entry's kind, used in the pinned list. */
export function entryKindLabel(entry: Entry) {
  switch (entry.type) {
    case 'roll':
      return 'Dice roll';
    case 'note':
      return 'Note';
    default:
      return 'Speech';
  }
}
