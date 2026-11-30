import { useSyncExternalStore } from 'react';

/** Entries a player pinned to the top of their own lists. Prototype store: lives for the app session. */
let pins: string[] = [];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return pins;
}

export function toggleJournalPin(entityId: string) {
  pins = pins.includes(entityId) ? pins.filter(id => id !== entityId) : [...pins, entityId];
  listeners.forEach(listener => listener());
}

export function useJournalPins(): string[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Puts pinned items first. Everything else keeps its order. */
export function pinnedFirst<T extends { id: string }>(items: T[], pinnedIds: string[]): T[] {
  return [...items].sort((a, b) => Number(pinnedIds.includes(b.id)) - Number(pinnedIds.includes(a.id)));
}
