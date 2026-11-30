import { ensureSignedIn, supabase } from './supabase';
import type { Entry, Identity, Session } from './sessionStore';

type SessionRow = {
  id: string;
  campaign_id: string;
  started_at: string;
  ended_at: string | null;
  status: 'active' | 'archived';
  session_number: number | null;
};

type EntryRow = {
  id: string;
  session_id: string;
  campaign_id: string;
  speaker_id: string;
  type: 'speech' | 'roll' | 'note' | 'lore';
  text: string;
  roll_die: string | null;
  roll_result: number | null;
  timestamp_ms: number;
  is_pinned: boolean;
  pinned_at_ms: number | null;
  ref_id: string | null;
  ref_kind: string | null;
};

const DUPLICATE = '23505';

function toSession(row: SessionRow): Session {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    startedAt: Date.parse(row.started_at),
    endedAt: row.ended_at ? Date.parse(row.ended_at) : null,
    status: row.status,
    number: row.session_number ?? undefined,
  };
}

function toEntry(row: EntryRow): Entry {
  return {
    id: row.id,
    sessionId: row.session_id,
    type: row.type,
    speakerId: row.speaker_id,
    text: row.text,
    rollData: row.roll_die && row.roll_result !== null ? { die: row.roll_die, result: row.roll_result } : null,
    timestamp: Number(row.timestamp_ms),
    isPinned: row.is_pinned,
    pinnedAt: row.pinned_at_ms !== null ? Number(row.pinned_at_ms) : null,
    refId: row.ref_id ?? null,
    refKind: row.ref_kind ?? null,
  };
}

/** Makes the DM's device the campaign's owner. The first device to do this becomes the DM. */
export async function ensureDmMembership(campaign: { id: string; code: string; title: string }) {
  await ensureSignedIn();
  const { error } = await supabase.rpc('create_campaign', {
    p_id: campaign.id,
    p_code: campaign.code,
    p_title: campaign.title,
  });
  if (error && error.code !== DUPLICATE) {
    throw error;
  }
}

/** Joins a campaign with the invite code, playing as one character. */
export async function joinCampaign(code: string, identity: Identity) {
  await ensureSignedIn();
  const { error } = await supabase.rpc('join_campaign', {
    p_code: code,
    p_character: identity.characterId,
    p_name: identity.name,
    p_meta: identity.meta,
  });
  if (error) {
    throw error;
  }
}

/** Every player character in the campaign, so each device can name the speakers. */
export async function fetchMembers(campaignId: string): Promise<Identity[]> {
  const { data, error } = await supabase
    .from('memberships')
    .select('character_id, character_name, character_meta')
    .eq('campaign_id', campaignId)
    .eq('role', 'player')
    .not('character_id', 'is', null);
  if (error) {
    throw error;
  }
  return (data as { character_id: string; character_name: string | null; character_meta: string | null }[]).map(
    row => ({
      characterId: row.character_id,
      name: row.character_name ?? 'Player',
      meta: row.character_meta ?? '',
    }),
  );
}

export async function fetchCampaignState(campaignId: string) {
  const [sessions, entries] = await Promise.all([
    supabase.from('sessions').select('*').eq('campaign_id', campaignId),
    supabase.from('entries').select('*').eq('campaign_id', campaignId),
  ]);
  if (sessions.error) {
    throw sessions.error;
  }
  if (entries.error) {
    throw entries.error;
  }
  return {
    sessions: (sessions.data as SessionRow[]).map(toSession),
    entries: (entries.data as EntryRow[]).map(toEntry),
  };
}

export async function pushSession(session: Session) {
  const user = await ensureSignedIn();
  const { error } = await supabase.from('sessions').insert({
    id: session.id,
    campaign_id: session.campaignId,
    started_at: new Date(session.startedAt).toISOString(),
    status: 'active',
    session_number: session.number ?? null,
    started_by: user.id,
  });
  if (error) {
    throw error;
  }
}

export async function pushSessionEnd(sessionId: string, endedAt: number) {
  await ensureSignedIn();
  const { error } = await supabase
    .from('sessions')
    .update({ status: 'archived', ended_at: new Date(endedAt).toISOString() })
    .eq('id', sessionId);
  if (error) {
    throw error;
  }
}

/** Removes an archived session; its transcript goes with it (entries cascade on the server). */
export async function pushSessionDelete(sessionId: string) {
  await ensureSignedIn();
  const { error } = await supabase.from('sessions').delete().eq('id', sessionId);
  if (error) {
    throw error;
  }
}

export async function pushEntry(entry: Entry, campaignId: string) {
  const user = await ensureSignedIn();
  const { error } = await supabase.from('entries').insert({
    id: entry.id,
    session_id: entry.sessionId,
    campaign_id: campaignId,
    author_id: user.id,
    speaker_id: entry.speakerId,
    type: entry.type,
    text: entry.text,
    roll_die: entry.rollData?.die ?? null,
    roll_result: entry.rollData?.result ?? null,
    timestamp_ms: entry.timestamp,
    is_pinned: entry.isPinned,
    pinned_at_ms: entry.pinnedAt,
    ref_id: entry.refId,
    ref_kind: entry.refKind,
  });
  if (error) {
    throw error;
  }
}

export async function pushPin(entryId: string, isPinned: boolean, pinnedAt: number | null) {
  await ensureSignedIn();
  const { error } = await supabase
    .from('entries')
    .update({ is_pinned: isPinned, pinned_at_ms: pinnedAt })
    .eq('id', entryId);
  if (error) {
    throw error;
  }
}

/** Calls onChange whenever sessions or entries in the campaign change, on any device. */
export function subscribeCampaign(campaignId: string, onChange: () => void) {
  const filter = `campaign_id=eq.${campaignId}`;
  // A unique name per subscription: reusing a name that is still closing fails.
  return supabase
    .channel(`campaign-${campaignId}-${Math.random().toString(36).slice(2, 9)}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'sessions', filter }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'entries', filter }, onChange)
    .subscribe();
}
