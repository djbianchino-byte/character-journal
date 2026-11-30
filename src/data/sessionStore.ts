import { useSyncExternalStore } from 'react';

import { pushEntry, pushPin, pushSession, pushSessionDelete, pushSessionEnd } from './backend';
import { campaign } from './campaign';
import type { Creation } from './creation';
import { sessionsHeldFor } from './dmStore';
import { readStorage, writeStorage } from './storage';

export type SessionStatus = 'active' | 'archived';
export type EntryType = 'speech' | 'roll' | 'note' | 'lore';

export type Session = {
  id: string;
  campaignId: string;
  startedAt: number;
  endedAt: number | null;
  status: SessionStatus;
  /** True once the server has confirmed the session. Only confirmed sessions can be removed by a refresh. */
  synced?: boolean;
  /** The session's number ("Session 14"). Fixed when it starts, so deleting another session never renumbers it. */
  number?: number;
};

export type RollData = {
  /** The expression as rolled, e.g. "1d20" or "1d8+3". */
  die: string;
  result: number;
};

export type Entry = {
  id: string;
  sessionId: string;
  type: EntryType;
  /** A speaker id from speakersFor(), or the DM id. */
  speakerId: string;
  text: string;
  rollData: RollData | null;
  timestamp: number;
  /** Focused at the table by the DM. */
  isPinned: boolean;
  pinnedAt: number | null;
  /** For lore entries: the location, character, event or item this points at. */
  refId: string | null;
  refKind: string | null;
};

/** The character a device plays as in one campaign. */
export type Identity = {
  characterId: string;
  name: string;
  meta: string;
  /** The choices made in character creation. Derived numbers are calculated from these. */
  creation?: Creation;
};

type SessionState = {
  sessions: Session[];
  entries: Entry[];
  /** Characters this device created or joined as, keyed by campaign id. */
  identities: Record<string, Identity>;
  /** Players who have joined each campaign, from the server. */
  members: Record<string, Identity[]>;
};

export const DM_SPEAKER_ID = 'dm';

const STORAGE_KEY = 'character-journal.sessions.v1';

let state: SessionState = { sessions: [], entries: [], identities: {}, members: {} };
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return state;
}

function commit(next: SessionState) {
  state = next;
  listeners.forEach(listener => listener());
  writeStorage(STORAGE_KEY, JSON.stringify(state)).catch(() => undefined);
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// Save problems are shown to the user, so they are kept as state rather than only logged.
let saveError: string | null = null;
const saveListeners = new Set<() => void>();

function setSaveError(next: string | null) {
  if (saveError === next) {
    return;
  }
  saveError = next;
  saveListeners.forEach(listener => listener());
}

function subscribeSaveError(listener: () => void) {
  saveListeners.add(listener);
  return () => {
    saveListeners.delete(listener);
  };
}

function describeSaveError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  if (/row-level security/i.test(message)) {
    return 'This device is not a member of this table with the right role. Join with the invite code, or use the DM device that created the table.';
  }
  return message;
}

// Uploads run one after another, so a session always lands before its entries.
let uploads: Promise<void> = Promise.resolve();

function upload(task: () => Promise<void>) {
  uploads = uploads
    .then(task)
    .then(() => setSaveError(null))
    .catch(error => {
      console.warn('Table sync failed', error);
      setSaveError(describeSaveError(error));
    });
}

/** Loads saved sessions. Called once from the root layout before the app renders. */
export async function hydrateSessions() {
  const timeout = new Promise<null>(resolve => setTimeout(() => resolve(null), 1500));
  try {
    const raw = await Promise.race([readStorage(STORAGE_KEY), timeout]);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SessionState>;
      state = {
        sessions: parsed.sessions ?? [],
        entries: parsed.entries ?? [],
        identities: parsed.identities ?? {},
        members: parsed.members ?? {},
      };
    }
  } catch {
    state = { sessions: [], entries: [], identities: {}, members: {} };
  }
  listeners.forEach(listener => listener());
}

/**
 * Merges a campaign's sessions and entries from the server. A session this device has
 * already archived stays archived, even if an older server copy still says active.
 * Archived sessions the server no longer has (deleted on another device) are removed here.
 */
export function applyRemote(campaignId: string, sessions: Session[], entries: Entry[]) {
  const remoteIds = new Set(sessions.map(entry => entry.id));
  const mergedSessions = new Map(state.sessions.map(entry => [entry.id, entry]));
  sessions.forEach(remote => {
    const local = mergedSessions.get(remote.id);
    mergedSessions.set(remote.id, local?.status === 'archived' && remote.status === 'active' ? local : { ...remote, number: remote.number ?? local?.number, synced: true });
  });
  const removed = new Set<string>();
  mergedSessions.forEach((local, id) => {
    if (local.campaignId === campaignId && local.status === 'archived' && local.synced && !remoteIds.has(id)) {
      removed.add(id);
    }
  });
  removed.forEach(id => mergedSessions.delete(id));
  const mergedEntries = new Map(state.entries.map(entry => [entry.id, entry]));
  entries.forEach(entry => mergedEntries.set(entry.id, entry));
  const keptEntries = [...mergedEntries.values()].filter(entry => !removed.has(entry.sessionId));
  commit({ ...state, sessions: [...mergedSessions.values()], entries: keptEntries });
}

function markSynced(sessionId: string) {
  commit({
    ...state,
    sessions: state.sessions.map(s => (s.id === sessionId ? { ...s, synced: true } : s)),
  });
}

/** Removes an archived session and its transcript from this device and from the table. */
export function deleteArchivedSession(sessionId: string) {
  const target = state.sessions.find(s => s.id === sessionId);
  if (!target || target.status !== 'archived') {
    return;
  }
  commit({
    ...state,
    sessions: state.sessions.filter(s => s.id !== sessionId),
    entries: state.entries.filter(e => e.sessionId !== sessionId),
  });
  upload(() => pushSessionDelete(sessionId));
}

export function applyMembers(campaignId: string, members: Identity[]) {
  commit({ ...state, members: { ...state.members, [campaignId]: members } });
}

export function setIdentity(campaignId: string, identity: Identity) {
  commit({ ...state, identities: { ...state.identities, [campaignId]: identity } });
}

/**
 * Session numbers for one campaign. Sessions from before numbers were stored are
 * numbered in the order they ran, after the sessions held before tracking began.
 */
function campaignSessionNumbers(source: SessionState, campaignId: string) {
  const base = sessionsHeldFor(campaignId);
  const ordered = source.sessions
    .filter(s => s.campaignId === campaignId)
    .sort((a, b) => a.startedAt - b.startedAt);
  const numbers = new Map<string, number>();
  let legacy = 0;
  ordered.forEach(session => {
    if (session.number !== undefined) {
      numbers.set(session.id, session.number);
    } else {
      legacy += 1;
      numbers.set(session.id, base + legacy);
    }
  });
  return numbers;
}

/** The number each session in a campaign was given, keyed by session id. */
export function useSessionNumbers(campaignId: string) {
  const current = useSessionState();
  return campaignSessionNumbers(current, campaignId);
}

function activeSessionIn(source: SessionState, campaignId: string) {
  return source.sessions.find(s => s.campaignId === campaignId && s.status === 'active') ?? null;
}

/** Starts a session for a campaign. Only one can be active, so a running one is returned as-is. */
export function startSession(campaignId: string): Session {
  const existing = activeSessionIn(state, campaignId);
  if (existing) {
    return existing;
  }
  const numbers = campaignSessionNumbers(state, campaignId);
  const session: Session = {
    id: makeId('session'),
    campaignId,
    startedAt: Date.now(),
    endedAt: null,
    status: 'active',
    number: Math.max(sessionsHeldFor(campaignId), ...numbers.values()) + 1,
  };
  commit({ ...state, sessions: [...state.sessions, session] });
  upload(() => pushSession(session).then(() => markSynced(session.id)));
  return session;
}

/** Ends and archives a session. Returns false if it already ended, so a double tap does nothing. */
export function endSession(sessionId: string): boolean {
  const target = state.sessions.find(s => s.id === sessionId);
  if (!target || target.status !== 'active') {
    return false;
  }
  const endedAt = Date.now();
  commit({
    ...state,
    sessions: state.sessions.map(s =>
      s.id === sessionId ? { ...s, status: 'archived', endedAt } : s,
    ),
  });
  upload(() => pushSessionEnd(sessionId, endedAt).then(() => markSynced(sessionId)));
  return true;
}

function appendEntry(
  sessionId: string,
  input: {
    type: EntryType;
    speakerId: string;
    text: string;
    rollData?: RollData;
    pinned?: boolean;
    refId?: string;
    refKind?: string;
  },
): Entry | null {
  const session = state.sessions.find(s => s.id === sessionId);
  // Archived sessions are read-only.
  if (!session || session.status !== 'active') {
    return null;
  }
  const now = Date.now();
  const pinned = input.pinned ?? false;
  const entry: Entry = {
    id: makeId('entry'),
    sessionId,
    type: input.type,
    speakerId: input.speakerId,
    text: input.text.trim(),
    rollData: input.rollData ?? null,
    timestamp: now,
    isPinned: pinned,
    pinnedAt: pinned ? now : null,
    refId: input.refId ?? null,
    refKind: input.refKind ?? null,
  };
  commit({ ...state, entries: [...state.entries, entry] });
  upload(() => pushEntry(entry, session.campaignId));
  return entry;
}

export function addSpeech(sessionId: string, speakerId: string, text: string) {
  if (!text.trim()) {
    return null;
  }
  return appendEntry(sessionId, { type: 'speech', speakerId, text });
}

export function addRoll(sessionId: string, speakerId: string, die: string, result: number) {
  return appendEntry(sessionId, {
    type: 'roll',
    speakerId,
    text: '',
    rollData: { die, result },
  });
}

export function addNote(sessionId: string, speakerId: string, text: string, focused: boolean) {
  if (!text.trim()) {
    return null;
  }
  return appendEntry(sessionId, { type: 'note', speakerId, text, pinned: focused });
}

/**
 * Focuses a lore entity (location, character, event or item) at the table. Focusing the
 * same entity again reuses its entry, so the focused list never gets duplicates.
 */
export function focusLore(sessionId: string, entity: { id: string; kind: string; title: string }) {
  const session = state.sessions.find(s => s.id === sessionId);
  if (!session || session.status !== 'active') {
    return;
  }
  const existing = state.entries.find(
    e => e.sessionId === sessionId && e.type === 'lore' && e.refId === entity.id,
  );
  if (existing) {
    if (!existing.isPinned) {
      toggleFocusEntry(existing.id);
    }
    return;
  }
  appendEntry(sessionId, {
    type: 'lore',
    speakerId: DM_SPEAKER_ID,
    text: entity.title,
    pinned: true,
    refId: entity.id,
    refKind: entity.kind,
  });
}


/** Focuses an entry at the table, or takes it off focus. */
export function toggleFocusEntry(entryId: string) {
  const entry = state.entries.find(e => e.id === entryId);
  if (!entry) {
    return;
  }
  const session = state.sessions.find(s => s.id === entry.sessionId);
  if (!session || session.status !== 'active') {
    return;
  }
  const now = Date.now();
  const isPinned = !entry.isPinned;
  const pinnedAt = isPinned ? now : null;
  commit({
    ...state,
    entries: state.entries.map(e => (e.id === entryId ? { ...e, isPinned, pinnedAt } : e)),
  });
  upload(() => pushPin(entryId, isPinned, pinnedAt));
}

export function useSessionState() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** The latest save problem, or null when the last save worked. */
export function useSaveError() {
  return useSyncExternalStore(subscribeSaveError, () => saveError, () => saveError);
}

/** The running session for a campaign, or null when the table is not live. */
export function useActiveSession(campaignId: string) {
  const current = useSessionState();
  return activeSessionIn(current, campaignId);
}

export function useSessionEntries(sessionId: string | null): Entry[] {
  const current = useSessionState();
  if (!sessionId) {
    return [];
  }
  return current.entries.filter(entry => entry.sessionId === sessionId);
}

/** Archived sessions for a campaign, newest first. */
export function useArchivedSessions(campaignId: string): Session[] {
  const current = useSessionState();
  return current.sessions
    .filter(s => s.campaignId === campaignId && s.status === 'archived')
    .sort((a, b) => (b.endedAt ?? 0) - (a.endedAt ?? 0));
}

export function useArchivedSessionCount(campaignId: string) {
  const current = useSessionState();
  return current.sessions.filter(s => s.campaignId === campaignId && s.status === 'archived').length;
}

export type Speaker = {
  id: string;
  name: string;
  tint: string;
  isDm: boolean;
};

const playerTints = ['#7a5c1f', '#5f6b8a', '#8a4a5e', '#5c7a3a', '#4f5f4a', '#6f512b'];

function tintFor(characterId: string) {
  const hash = [...characterId].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return playerTints[hash % playerTints.length];
}

/** Everyone who can speak at the table: the DM, plus the players who have joined. */
export function speakersFor(campaignId: string): Speaker[] {
  const members = state.members[campaignId] ?? [];
  const players: Speaker[] =
    members.length > 0
      ? members.map(member => ({
          id: member.characterId,
          name: member.name,
          tint: tintFor(member.characterId),
          isDm: false,
        }))
      : campaignId === campaign.id
        ? campaign.roster.map(player => ({
            id: player.id,
            name: player.name,
            tint: player.tint,
            isDm: false,
          }))
        : [];
  return [{ id: DM_SPEAKER_ID, name: 'Dungeon Master', tint: '#4f5f4a', isDm: true }, ...players];
}

/** The character this device created or joined with, or null if there is none yet. */
export function savedIdentity(campaignId: string): Identity | null {
  return state.identities[campaignId] ?? null;
}

/** Whether this device has created a character for a campaign yet. */
export function hasIdentity(campaignId: string) {
  return Boolean(state.identities[campaignId]);
}

/** The character this device plays as in a campaign. */
export function identityFor(campaignId: string): Identity {
  const saved = state.identities[campaignId];
  if (saved) {
    return saved;
  }
  if (campaignId === campaign.id) {
    const me = campaign.roster.find(player => player.isYou) ?? campaign.roster[0];
    return { characterId: me.id, name: me.name, meta: me.meta };
  }
  return { characterId: 'player', name: 'You', meta: '' };
}
