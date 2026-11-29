import { useSyncExternalStore } from 'react';

/**
 * Whether the banner behind the sheet is compact. Overlays such as the
 * abilities and dice panels read this so they sit below the right header.
 */
let compact = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return compact;
}

export function setHeaderCompact(next: boolean) {
  if (next === compact) {
    return;
  }
  compact = next;
  listeners.forEach(listener => listener());
}

export function useHeaderCompact() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
