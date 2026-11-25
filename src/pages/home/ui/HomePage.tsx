'use client';

import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpenCheck, Lightbulb, MessageCircleQuestion, Upload, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { studyQueueQuery } from '@/entities/study-card';
import { viewerQuery } from '@/entities/viewer';
import { ButtonLink } from '@/shared/ui';
import { AppShell } from '@/widgets/app-shell';
import { RecentSessions } from '@/widgets/recent-sessions';
import { SystemStatus } from '@/widgets/system-status';

function greeting(date: Date) {
  const h = date.getHours();
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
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
  const viewer = useQuery(viewerQuery());
  const canStudy = viewer.data?.permissions.includes('study:use') ?? false;
  const queue = useQuery({ ...studyQueueQuery(), enabled: canStudy });
  const name = viewer.data?.displayName.split(/\s+/)[0] ?? '';
  const due = queue.data ? queue.data.dueCount + queue.data.newCount : null;

  return (
    <section className="traces relative overflow-hidden rounded-2xl border border-line bg-surface-2 p-6 sm:p-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium text-accent">{greeting(new Date())}{name && `, ${name}`}</p>
          <h1 className="text-3xl font-semibold sm:text-4xl">
            {due === null ? '¿Qué estudiamos hoy?' : due > 0 ? `Tienes ${due} tarjeta${due === 1 ? '' : 's'} para repasar` : 'Estás al día con tus repasos'}
          </h1>
          <p className="max-w-xl text-muted">Busca un concepto, pregunta por voz o retoma una clase en el segundo exacto.</p>
        </div>
        {canStudy && due !== null && due > 0 && (
          <ButtonLink href="/study" size="lg" icon={<BookOpenCheck className="size-5" aria-hidden />}>
            Empezar repaso
          </ButtonLink>
        )}
      </div>
    </section>
  );
}

export function HomePage() {
  const viewer = useQuery(viewerQuery());
  const perms = viewer.data?.permissions ?? [];
  const canUpload = perms.includes('audio:upload');
  return (
    <AppShell>
      <div className="flex flex-col gap-8">
        <Hero />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <QuickAction href="/ask" Icon={MessageCircleQuestion} title="Preguntar" text="Por texto o voz; responde con citas de tus clases." tone="bg-info-soft text-info" />
          <QuickAction href="/concepts" Icon={Lightbulb} title="Conceptos" text="Todo lo que se explicó, con el momento de cada mención." tone="bg-warn-soft text-warn" />
          {canUpload ? (
            <QuickAction href="/upload" Icon={Upload} title="Subir clase" text="Audio o video; se transcribe y se analiza solo." tone="bg-success-soft text-success" />
          ) : (
            perms.includes('study:use') && <QuickAction href="/study" Icon={BookOpenCheck} title="Repasar" text="Tarjetas programadas con FSRS." tone="bg-success-soft text-success" />
          )}
        </div>
        <RecentSessions emptyAction={canUpload ? <ButtonLink href="/upload" icon={<Upload className="size-4" aria-hidden />}>Subir la primera clase</ButtonLink> : undefined} />
        <div className="flex justify-center pt-2">
          <SystemStatus />
        </div>
      </div>
    </AppShell>
  );
}
