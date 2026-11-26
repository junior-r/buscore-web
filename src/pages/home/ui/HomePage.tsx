'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpenCheck, Lightbulb, MessageCircleQuestion, Upload, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { studyQueueQuery } from '@/entities/study-card';
import { viewerQuery } from '@/entities/viewer';
import { ButtonLink } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { RecentSessions } from '@/widgets/recent-sessions';
import { SystemStatus } from '@/widgets/system-status';

function greetingKey(date: Date) {
  const h = date.getHours();
  return h < 12 ? 'morning' : h < 19 ? 'afternoon' : 'evening';
}

function QuickAction({ href, Icon, title, text, tone }: { href: string; Icon: LucideIcon; title: string; text: string; tone: string }) {
  return (
    <Link href={href} className="lift group flex items-center gap-4 rounded-xl border border-line bg-surface p-4 shadow-card sm:flex-col sm:items-start sm:p-5">
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${tone}`}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className="flex items-center gap-1.5 font-semibold">
          {title}
          <ArrowRight className="size-4 text-muted transition-transform duration-150 group-hover:translate-x-[3px]" aria-hidden />
        </span>
        <span className="text-sm text-muted">{text}</span>
      </span>
    </Link>
  );
}

function Hero() {
  const t = useTranslations('home');
  const viewer = useQuery(viewerQuery());
  const canStudy = viewer.data?.permissions.includes('study:use') ?? false;
  const queue = useQuery({ ...studyQueueQuery(), enabled: canStudy });
  const name = viewer.data?.displayName.split(/\s+/)[0] ?? '';
  const due = queue.data ? queue.data.dueCount + queue.data.newCount : null;

  return (
    <section className="traces relative overflow-hidden rounded-2xl border border-line bg-surface-2 p-6 sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-accent">{name ? t('greeting', { greeting: t(greetingKey(new Date())), name }) : t(greetingKey(new Date()))}</p>
          <h1 className="text-3xl font-semibold sm:text-4xl">
            {due === null ? t('titleDefault') : due > 0 ? t('titleDue', { count: due }) : t('titleDone')}
          </h1>
          <p className="max-w-xl text-muted">{t('intro')}</p>
        </div>
        {canStudy && due !== null && due > 0 && (
          <ButtonLink href="/study" size="lg" icon={<BookOpenCheck className="size-5" aria-hidden />}>
            {t('startReview')}
          </ButtonLink>
        )}
      </div>
    </section>
  );
}

export function HomePage() {
  const t = useTranslations('home');
  const viewer = useQuery(viewerQuery());
  const perms = viewer.data?.permissions ?? [];
  const canUpload = perms.includes('audio:upload');
  return (
    <AppShell>
      <div className="flex flex-col gap-8">
        <Hero />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <QuickAction href="/ask" Icon={MessageCircleQuestion} title={t('askTitle')} text={t('askText')} tone="bg-info-soft text-info" />
          <QuickAction href="/concepts" Icon={Lightbulb} title={t('conceptsTitle')} text={t('conceptsText')} tone="bg-warn-soft text-warn" />
          {canUpload ? (
            <QuickAction href="/upload" Icon={Upload} title={t('uploadTitle')} text={t('uploadText')} tone="bg-success-soft text-success" />
          ) : (
            perms.includes('study:use') && <QuickAction href="/study" Icon={BookOpenCheck} title={t('studyTitle')} text={t('studyText')} tone="bg-success-soft text-success" />
          )}
        </div>
        <RecentSessions emptyAction={canUpload ? <ButtonLink href="/upload" icon={<Upload className="size-4" aria-hidden />}>{t('firstUpload')}</ButtonLink> : undefined} />
        <div className="flex justify-center pt-2">
          <SystemStatus />
        </div>
      </div>
    </AppShell>
  );
}
