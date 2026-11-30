import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import {
  ensureDmMembership,
  fetchCampaignState,
  fetchMembers,
  joinCampaign,
  subscribeCampaign,
} from './backend';
import { applyMembers, applyRemote, type Identity } from './sessionStore';
import { supabase } from './supabase';

type CampaignRef = { id: string; code: string; title: string };

export type SyncState = {
  ready: boolean;
  error: string | null;
};

function describe(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  return 'Unknown error';
}

/**
 * Keeps this device in step with the table. The DM creates the campaign on first use.
 * Players join with the invite code, playing as the character they created.
 */
export function useCampaignSync(
  campaign: CampaignRef | undefined,
  mode: 'dm' | 'player',
  identity: Identity | null,
): SyncState {
  const [state, setState] = useState<SyncState>({ ready: false, error: null });
  const id = campaign?.id;
  const code = campaign?.code;
  const title = campaign?.title;
  const characterId = identity?.characterId;
  const characterName = identity?.name;
  const characterMeta = identity?.meta;

  useEffect(() => {
    if (!id || !code || !title) {
      return;
    }
    if (mode === 'player' && (!characterId || !characterName || characterMeta === undefined)) {
      return;
    }
    let cancelled = false;
    let channel: RealtimeChannel | null = null;

    async function refresh() {
      const [next, members] = await Promise.all([fetchCampaignState(id as string), fetchMembers(id as string)]);
      if (!cancelled) {
        applyRemote(id as string, next.sessions, next.entries);
        applyMembers(id as string, members);
      }
    }

    async function start() {
      try {
        if (mode === 'dm') {
          await ensureDmMembership({ id: id as string, code: code as string, title: title as string });
        } else {
          await joinCampaign(code as string, {
            characterId: characterId as string,
            name: characterName as string,
            meta: characterMeta as string,
          });
        }
        await refresh();
        if (cancelled) {
          return;
        }
        channel = subscribeCampaign(id as string, () => {
          refresh().catch(error => console.warn('Table refresh failed', error));
        });
        setState({ ready: true, error: null });
      } catch (error) {
        if (!cancelled) {
          setState({ ready: false, error: describe(error) });
        }
      }
    }

    start();
    return () => {
      cancelled = true;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [id, code, title, mode, characterId, characterName, characterMeta]);

  return state;
}
