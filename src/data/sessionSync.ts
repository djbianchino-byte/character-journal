import type { RealtimeChannel } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import { ensureDmMembership, fetchCampaignState, joinCampaign, subscribeCampaign } from './backend';
import { applyRemote } from './sessionStore';
import { supabase } from './supabase';

type CampaignRef = { id: string; code: string; title: string };

export type SyncState = {
  ready: boolean;
  error: string | null;
};

function describe(error: unknown) {
  return error instanceof Error ? error.message : 'Unknown error';
}

/**
 * Keeps this device's sessions and transcripts in step with the table.
 * The DM creates the campaign on first use. Players join with the invite code.
 */
export function useCampaignSync(
  campaign: CampaignRef | undefined,
  mode: 'dm' | 'player',
  characterId: string,
): SyncState {
  const [state, setState] = useState<SyncState>({ ready: false, error: null });
  const id = campaign?.id;
  const code = campaign?.code;
  const title = campaign?.title;

  useEffect(() => {
    if (!id || !code || !title) {
      return;
    }
    let cancelled = false;
    let channel: RealtimeChannel | null = null;

    async function refresh() {
      const next = await fetchCampaignState(id as string);
      if (!cancelled) {
        applyRemote(next.sessions, next.entries);
      }
    }

    async function start() {
      try {
        if (mode === 'dm') {
          await ensureDmMembership({ id: id as string, code: code as string, title: title as string });
        } else {
          await joinCampaign(code as string, characterId);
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
  }, [id, code, title, mode, characterId]);

  return state;
}
