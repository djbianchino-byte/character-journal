import { useSyncExternalStore } from 'react';

/**
 * Layout state of the sheet behind any overlay. The abilities and dice panels
 * read this so they sit below the header that is actually on screen.
 */
type SheetLayout = {
  /** The banner is compact while a journal page is open. */
  compact: boolean;
  /** The ability strip has scrolled away on a journal page. */
  abilityCollapsed: boolean;
};

let layout: SheetLayout = { compact: false, abilityCollapsed: false };
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return layout;
}

function update(patch: Partial<SheetLayout>) {
  const next = { ...layout, ...patch };
  if (next.compact === layout.compact && next.abilityCollapsed === layout.abilityCollapsed) {
    return;
  }
  layout = next;
  listeners.forEach(listener => listener());
}

export function setHeaderCompact(compact: boolean) {
  update({ compact });
}

export function setAbilityCollapsed(abilityCollapsed: boolean) {
  update({ abilityCollapsed });
}

export function useSheetLayout() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
