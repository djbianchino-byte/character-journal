import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AddButton, SmallButton } from '../../../components/AddButton';
import { AddFab } from '../../../components/AddFab';
import { DmCreateSheet } from '../../../components/DmCreateSheet';
import { EntityCard } from '../../../components/EntityCard';
import { EnvelopeIcon } from '../../../components/HeaderIcons';
import { PaperCard } from '../../../components/PaperCard';
import { PaperScreen } from '../../../components/PaperScreen';
import { PartyRow } from '../../../components/PartyRow';
import { TabRow, type TabItem } from '../../../components/TabRow';
import { campaign } from '../../../data/campaign';
import {
  nextSessionLine,
  updateCampaign,
  useCampaigns,
  type NextSession,
} from '../../../data/campaignList';
import { togglePin, useDm, type DmEntity, type EntityKind } from '../../../data/dmStore';
import { useCampaignSync } from '../../../data/sessionSync';
import { startSession, useActiveSession, useArchivedSessionCount } from '../../../data/sessionStore';
import { colors, fonts, radius } from '../../../theme';

const quillIcon = require('../../../../assets/ui/icon-quill.png');

type DmTab = 'campaign' | 'locations' | 'characters' | 'events' | 'items';

const tabs: TabItem<DmTab>[] = [
  { key: 'campaign', label: 'Campaign' },
  { key: 'locations', label: 'Locations' },
  { key: 'characters', label: 'Characters' },
  { key: 'events', label: 'Events' },
  { key: 'items', label: 'Items' },
];

const tabKind: Partial<Record<DmTab, EntityKind>> = {
  locations: 'location',
  characters: 'character',
  events: 'event',
  items: 'item',
};

export default function DmCampaignScreen() {
  const router = useRouter();
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const campaigns = useCampaigns();
  const item = campaigns.find(entry => entry.id === id);
  const dm = useDm(id);
  const activeSession = useActiveSession(id);
  const archivedCount = useArchivedSessionCount(id);
  useCampaignSync(item, 'dm', null);
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'recent' | 'alpha'>('recent');

  const active: DmTab = tabs.some(entry => entry.key === tab) ? (tab as DmTab) : 'campaign';

  function leave() {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/' as never);
  }

  if (!item) {
    return (
      <PaperScreen kicker="Dungeon master" title="Campaign not found" onBack={leave}>
        <PaperCard>
          <Text style={styles.body}>This table is no longer in your list. Go back and choose another campaign.</Text>
        </PaperCard>
      </PaperScreen>
    );
  }

  const campaignId = item.id;
  // The sample party belongs to The Ashen Crown only.
  const hasParty = campaignId === campaign.id;
  const pinned = dm.entities.filter(entry => entry.pinned);

  function changeTab(next: DmTab) {
    setQuery('');
    router.setParams({ tab: next });
  }

  function openEntity(entity: DmEntity) {
    router.push(`/dm/${campaignId}/entity/${entity.id}` as never);
  }

  function addNew(kind: EntityKind, pinnedOnAdd = false) {
    router.push(`/dm/${campaignId}/new?kind=${kind}${pinnedOnAdd ? '&pinned=1' : ''}` as never);
  }

  function listFor(kind: EntityKind) {
    return dm.entities.filter(entry => entry.kind === kind);
  }

  const currentKind = tabKind[active];
  const searchText = query.trim().toLowerCase();

  function visibleEntities(kind: EntityKind) {
    const matches = listFor(kind).filter(entity => {
      if (!searchText) {
        return true;
      }
      return [entity.title, entity.subtitle, entity.body].some(text => text.toLowerCase().includes(searchText));
    });
    if (sort === 'alpha') {
      return [...matches].sort((a, b) => a.title.localeCompare(b.title));
    }
    return [...matches].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
  }

  return (
    <PaperScreen
      kicker="Dungeon master"
      title={item.title}
      onBack={leave}
      scroll={false}
      headerAction={
        <Pressable
          onPress={() => router.push(`/dm/${campaignId}/info` as never)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Campaign info"
        >
          <EnvelopeIcon />
        </Pressable>
      }
      overlay={
        <>
          <AddFab onPress={() => setCreating(true)} />
          {creating ? (
            <DmCreateSheet
              onClose={() => setCreating(false)}
              onPick={kind => {
                setCreating(false);
                addNew(kind);
              }}
            />
          ) : null}
        </>
      }
    >
      <TabRow tabs={tabs} active={active} onChange={changeTab} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {active === 'campaign' ? (
          <View style={styles.gap}>
            {activeSession ? (
              <PaperCard label="Session running">
                <Text style={styles.body}>Open the tabletop to run the table. Lore is still here while you play.</Text>
                <AddButton
                  label="Open the tabletop"
                  primary
                  onPress={() => router.push(`/live/${campaignId}?as=dm` as never)}
                />
              </PaperCard>
            ) : (
              <NextSessionCard campaignId={campaignId} session={item.nextSession} live={false} />
            )}

            <PaperCard style={styles.gap}>
              <Pressable
                onPress={() => router.push(`/dm/${campaignId}/archive` as never)}
                accessibilityRole="button"
                accessibilityLabel="Session archive"
                style={styles.pinnedHead}
              >
                <View style={styles.pinnedTitle}>
                  <Text style={styles.pinnedLabel}>Session archive · {archivedCount}</Text>
                  <Text style={styles.chevron}>›</Text>
                </View>
              </Pressable>
            </PaperCard>

            <PaperCard label="About" style={styles.gap}>
              <Text style={styles.body}>{item.description}</Text>
            </PaperCard>

            <View style={styles.gap}>
              {pinned.length === 0 ? (
                <Text style={styles.empty}>Nothing is pinned to the campaign yet.</Text>
              ) : (
                pinned.map(entity => (
                  <EntityCard
                    key={entity.id}
                    entity={entity}
                    onPress={() => openEntity(entity)}
                    onTogglePin={() => togglePin(campaignId, entity.id)}
                  />
                ))
              )}
            </View>
          </View>
        ) : null}

        {active === 'characters' && hasParty ? (
          <View style={styles.gap}>
            <PaperCard label="The party">
              {campaign.roster.map(player => (
                <PartyRow
                  key={player.id}
                  name={player.name}
                  initial={player.initial}
                  meta={player.meta}
                  tint={player.tint}
                  isYou={player.isYou}
                  onPress={() => router.push(`/dm/${campaignId}/character/${player.id}` as never)}
                />
              ))}
            </PaperCard>
          </View>
        ) : null}

        {currentKind ? (
          <View style={styles.gap}>
            <View style={styles.searchRow}>
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={`Search ${tabs.find(tab => tab.key === active)?.label.toLowerCase() ?? ''}`}
                placeholderTextColor={colors.muted}
                accessibilityLabel="Search"
                style={styles.searchInput}
              />
              <SmallButton
                label={sort === 'recent' ? 'Recent' : 'A–Z'}
                accessibilityLabel={sort === 'recent' ? 'Sorted by recent. Switch to A to Z' : 'Sorted A to Z. Switch to recent'}
                onPress={() => setSort(current => (current === 'recent' ? 'alpha' : 'recent'))}
              />
            </View>

            {visibleEntities(currentKind).length === 0 ? (
              <Text style={styles.empty}>{searchText ? 'No matches.' : 'Nothing here yet.'}</Text>
            ) : (
              <View style={styles.listGap}>
              {visibleEntities(currentKind).map(entity => (
                <EntityCard
                  key={entity.id}
                  entity={entity}
                  onPress={() => openEntity(entity)}
                  onTogglePin={() => togglePin(campaignId, entity.id)}
                />
              ))}
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>
    </PaperScreen>
  );
}
type NextSessionCardProps = {
  campaignId: string;
  session: NextSession;
  live: boolean;
};

/** What players see for the next session: date, time and meeting place. The DM edits it here. */
/** A collapsed "Next session" block that opens to the session details. */
function NextSessionCard({ campaignId, session, live }: NextSessionCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <PaperCard style={styles.gap}>
      <Pressable
        onPress={() => setExpanded(open => !open)}
        accessibilityRole="button"
        accessibilityLabel="Next session"
        accessibilityState={{ expanded }}
        style={({ pressed }) => [styles.nextCta, pressed && styles.dim]}
      >
        <View style={styles.nextCtaBody}>
          <Text style={styles.nextCtaKicker}>Next session</Text>
          <Text style={styles.nextCtaTitle}>{nextSessionLine(session)}</Text>
        </View>
        <Text style={styles.nextCtaChevron}>{expanded ? '▾' : '▸'}</Text>
      </Pressable>
      {expanded ? <NextSessionBody campaignId={campaignId} session={session} live={live} /> : null}
    </PaperCard>
  );
}

function NextSessionBody({ campaignId, session, live }: NextSessionCardProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<NextSession>(session);

  function open() {
    setDraft(session);
    setEditing(true);
  }

  function save() {
    updateCampaign(campaignId, { nextSession: draft });
    setEditing(false);
  }

  return (
    <View style={styles.settingsBody}>
      <View style={styles.bodyHead}>
        <Pressable
          onPress={editing ? () => setEditing(false) : open}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={editing ? 'Cancel editing next session' : 'Edit next session'}
        >
          <Image source={quillIcon} style={styles.quill} resizeMode="contain" />
        </Pressable>
      </View>
      {editing ? (
        <View style={styles.sessionForm}>
          <View style={styles.sessionRow}>
            <View style={styles.sessionMonth}>
              <Text style={styles.fieldLabel}>Month</Text>
              <TextInput
                value={draft.month}
                onChangeText={month => setDraft(current => ({ ...current, month }))}
                maxLength={9}
                accessibilityLabel="Next session month"
                style={styles.fieldInput}
              />
            </View>
            <View style={styles.sessionDay}>
              <Text style={styles.fieldLabel}>Day</Text>
              <TextInput
                value={draft.day}
                onChangeText={day => setDraft(current => ({ ...current, day }))}
                maxLength={4}
                accessibilityLabel="Next session day"
                style={styles.fieldInput}
              />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Time</Text>
          <TextInput
            value={draft.time}
            onChangeText={time => setDraft(current => ({ ...current, time }))}
            maxLength={40}
            accessibilityLabel="Next session time"
            style={styles.fieldInput}
          />

          <Text style={styles.fieldLabel}>Where</Text>
          <TextInput
            value={draft.place}
            onChangeText={place => setDraft(current => ({ ...current, place }))}
            maxLength={40}
            accessibilityLabel="Next session place"
            style={styles.fieldInput}
          />

          <View style={styles.sessionActions}>
            <Pressable
              onPress={() => setEditing(false)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.cancel, pressed && styles.dim]}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <SmallButton label="Save" primary accessibilityLabel="Save next session" onPress={save} />
          </View>
        </View>
      ) : (
        <>
          <Text style={styles.nextTitle}>{nextSessionLine(session)}</Text>
          {session.place ? <Text style={styles.body}>{session.place}</Text> : null}
        </>
      )}

      <Text style={[styles.body, styles.sessionStatus]}>
        {live ? 'The table is live. End the session from the tabletop when you wrap up.' : 'Not started yet.'}
      </Text>
      <AddButton
        label={live ? 'Open the tabletop' : 'Start session'}
        primary
        onPress={() => {
          if (!live) {
            startSession(campaignId);
          }
          router.push(`/live/${campaignId}?as=dm` as never);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  nextCta: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.greenDeep,
    backgroundColor: colors.green,
  },
  nextCtaBody: {
    flex: 1,
    gap: 2,
  },
  nextCtaKicker: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: colors.goldLight,
  },
  nextCtaTitle: {
    fontFamily: fonts.display,
    fontSize: 24,
    lineHeight: 27,
    color: colors.goldLight,
  },
  nextCtaChevron: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 24,
    color: colors.goldLight,
  },

  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
  },
  pickTitle: {
    flex: 1,
  },
  backLink: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
    marginBottom: 4,
  },
  code: {
    fontFamily: fonts.numeral,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: 4,
    color: colors.ink,
    marginBottom: 6,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    lineHeight: 19,
    color: colors.ink,
  },
  nextTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 25,
    color: colors.ink,
    marginBottom: 4,
  },
  sessionForm: {
    gap: 4,
  },
  sessionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  sessionMonth: {
    flex: 1,
  },
  sessionDay: {
    width: 86,
  },
  fieldLabel: {
    marginTop: 6,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 12,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  fieldInput: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 19,
    color: colors.ink,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: 3,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  sessionActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 14,
    marginTop: 10,
  },
  cancel: {
    paddingVertical: 6,
  },
  cancelText: {
    fontFamily: fonts.display,
    fontSize: 16,
    color: colors.muted,
  },
  save: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    backgroundColor: colors.green,
  },
  saveText: {
    fontFamily: fonts.display,
    fontSize: 16,
    color: colors.goldLight,
  },
  dim: {
    opacity: 0.7,
  },
  sessionStatus: {
    marginTop: 8,
  },
  settingsBody: {
    marginTop: 10,
    gap: 6,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 11,
    paddingBottom: 120,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 19,
    color: colors.ink,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: 3,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  filter: {
    height: 44,
    paddingHorizontal: 12,
    justifyContent: 'center',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  listGap: {
    marginTop: 12,
    gap: 8,
  },
  filterText: {
    fontFamily: fonts.display,
    fontSize: 15,
    lineHeight: 18,
    color: colors.ink,
  },
  bodyHead: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  quill: {
    width: 19,
    height: 15,
  },
  empty: {
    fontFamily: fonts.displayItalic,
    fontSize: 14,
    lineHeight: 19,
    color: colors.muted,
  },
  gap: {
    marginTop: 11,
  },
  pinnedHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pinnedTitle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pinnedLabel: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: colors.ink,
  },
  chevron: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.muted,
  },
  pinnedToggle: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 13,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  pinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 8,
    marginTop: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.borderSoft,
  },
  pinRowLast: {
    borderBottomWidth: 0,
  },
  pinOpen: {
    flex: 1,
  },
  pinKind: {
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 13,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: colors.muted,
  },
  pinTitle: {
    fontFamily: fonts.display,
    fontSize: 18,
    lineHeight: 21,
    color: colors.ink,
  },
  unpin: {
    fontFamily: fonts.display,
    fontSize: 15,
    color: colors.hp,
  },
  pinAction: {
    fontFamily: fonts.display,
    fontSize: 15,
    color: colors.green,
  },
});
