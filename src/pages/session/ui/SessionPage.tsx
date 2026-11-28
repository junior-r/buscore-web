'use client';

import { FileText, Share2, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { AppShell } from '@/widgets/app-shell';
import { ConceptMapView } from '@/widgets/concept-map';
import { SessionDiagrams } from '@/widgets/session-diagrams';
import { SessionPlayer } from '@/widgets/session-player';

type Tab = 'transcript' | 'visuals' | 'map';

/**
 * Session view. Desktop: player + transcript on the left, visuals / concept map in a sticky panel
 * on the right, so diagrams never sit below a long transcript. Phones: the player stays on top and
 * tabs switch between transcript, visuals and the concept map.
 */
export function SessionPage({ id, startSec }: { id: string; startSec?: number }) {
  const t = useTranslations('workspace');
  const [tab, setTab] = useState<Tab>('transcript');
  // The side panel never shows the transcript (it is already on the left on desktop).
  const panel: Exclude<Tab, 'transcript'> = tab === 'map' ? 'map' : 'visuals';

  const tabs = (items: { id: Tab; label: string; icon: ReactNode }[], className = '') => (
    <div role="tablist" aria-label={t('label')} className={`flex gap-1 rounded-full border border-line bg-surface p-1 ${className}`}>
      {items.map((item) => {
        const active = item.id === tab || (item.id === panel && tab === 'transcript' && !items.some((i) => i.id === 'transcript'));
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => setTab(item.id)}
            className={`step flex h-10 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium ${active ? 'bg-accent text-accent-ink shadow-card' : 'text-muted hover:text-ink'}`}
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );

  const transcriptTab = { id: 'transcript' as const, label: t('transcript'), icon: <FileText className="size-4" aria-hidden /> };
  const visualsTab = { id: 'visuals' as const, label: t('visuals'), icon: <Sparkles className="size-4" aria-hidden /> };
  const mapTab = { id: 'map' as const, label: t('conceptMap'), icon: <Share2 className="size-4" aria-hidden /> };

  return (
    <AppShell>
      <SessionPlayer
        sessionId={id}
        startSec={startSec}
        showTranscript={tab === 'transcript'}
        tabBar={tabs([transcriptTab, visualsTab, mapTab])}
        aside={
          <div className="flex flex-col gap-4">
            {tabs([visualsTab, mapTab], 'hidden lg:flex')}
            <div role="tabpanel">{panel === 'map' ? <ConceptMapView sessionId={id} /> : <SessionDiagrams sessionId={id} />}</div>
          </div>
        }
      />
    </AppShell>
  );
}
