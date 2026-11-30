import { type Entry, type Session } from './sessionStore';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Short label for an entry's kind, used in the pinned list. */
export function entryKindLabel(entry: Entry) {
  switch (entry.type) {
    case 'roll':
      return 'Dice roll';
    case 'note':
      return 'Note';
    case 'lore':
      return entry.refKind ? `Lore · ${entry.refKind}` : 'Lore';
    default:
      return 'Speech';
  }
}

/** "Nov 14, 2026" for a timestamp. */
export function formatDay(timestamp: number) {
  const date = new Date(timestamp);
  return `${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/** How long a session ran, in milliseconds. */
export function sessionLength(session: Session) {
  return session.endedAt ? session.endedAt - session.startedAt : 0;
}
