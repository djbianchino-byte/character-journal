import { useSyncExternalStore } from 'react';

import { pushEntry, pushPin, pushSession, pushSessionEnd } from './backend';
import { campaign } from './campaign';
import { readStorage, writeStorage } from './storage';

export type SessionStatus = 'active' | 'archived';
export type EntryType = 'speech' | 'roll' | 'note';

export type Session = {
  id: string;
  campaignId: string;
  startedAt: number;
  endedAt: number | null;
  status: SessionStatus;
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
  isPinned: boolean;
  pinnedAt: number | null;
};

type SessionState = {
  sessions: Session[];
  entries: Entry[];
};

export const DM_SPEAKER_ID = 'dm';

const STORAGE_KEY = 'character-journal.sessions.v1';

let state: SessionState = { sessions: [], entries: [] };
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

/** Changes are kept on this device first. A failed upload is logged and retried on the next change. */
function reportSyncError(error: unknown) {
  console.warn('Table sync failed', error);
}

// Uploads run one after another, so a session always lands before its entries.
let uploads: Promise<void> = Promise.resolve();

function upload(task: () => Promise<void>) {
  uploads = uploads.then(task).catch(reportSyncError);
}

/** Merges sessions and entries from the server. Newer copies replace local ones with the same id. */
export function applyRemote(sessions: Session[], entries: Entry[]) {
  const mergedSessions = new Map(state.sessions.map(entry => [entry.id, entry]));
  sessions.forEach(entry => mergedSessions.set(entry.id, entry));
  const mergedEntries = new Map(state.entries.map(entry => [entry.id, entry]));
  entries.forEach(entry => mergedEntries.set(entry.id, entry));
  commit({ sessions: [...mergedSessions.values()], entries: [...mergedEntries.values()] });
}

/**
 * Loads saved sessions. Called once from the root layout before the app renders.
 * Gives up after a short wait so a storage problem never blocks the whole app.
 */
export async function hydrateSessions() {
  const timeout = new Promise<null>(resolve => setTimeout(() => resolve(null), 1500));
  try {
    const raw = await Promise.race([readStorage(STORAGE_KEY), timeout]);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SessionState>;
      state = { sessions: parsed.sessions ?? [], entries: parsed.entries ?? [] };
    }
  } catch {
    state = { sessions: [], entries: [] };
  }
  listeners.forEach(listener => listener());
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
  const session: Session = {
    id: makeId('session'),
    campaignId,
    startedAt: Date.now(),
    endedAt: null,
    status: 'active',
  };
  commit({ ...state, sessions: [...state.sessions, session] });
  upload(() => pushSession(session));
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
  upload(() => pushSessionEnd(sessionId, endedAt));
  return true;
}

function appendEntry(
  sessionId: string,
  input: { type: EntryType; speakerId: string; text: string; rollData?: RollData; pinned?: boolean },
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

export function addNote(sessionId: string, speakerId: string, text: string, pinned: boolean) {
  if (!text.trim()) {
    return null;
  }
  return appendEntry(sessionId, { type: 'note', speakerId, text, pinned });
}

export function togglePinEntry(entryId: string) {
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

/** Everyone who can speak at the table. Players are only listed for the sample party. */
export function speakersFor(campaignId: string): Speaker[] {
  const players: Speaker[] =
    campaignId === campaign.id
      ? campaign.roster.map(player => ({
          id: player.id,
          name: player.name,
          tint: player.tint,
          isDm: false,
        }))
      : [];
  return [{ id: DM_SPEAKER_ID, name: 'Dungeon Master', tint: '#4f5f4a', isDm: true }, ...players];
}

/** The player this device plays as. */
export function localPlayerId() {
  return campaign.roster.find(player => player.isYou)?.id ?? campaign.roster[0]?.id ?? DM_SPEAKER_ID;
}
