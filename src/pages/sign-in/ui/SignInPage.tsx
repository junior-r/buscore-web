import { AudioLines, BookOpenCheck, Search } from 'lucide-react';
import { SignInForm } from '@/features/auth';
import { ThemeSwitch } from '@/features/theme-switch';
import { Wordmark } from '@/shared/ui';

const POINTS = [
  { Icon: AudioLines, text: 'Cada clase, transcrita y sincronizada al segundo.' },
  { Icon: Search, text: 'Busca un número de parte o una idea y salta al momento exacto.' },
  { Icon: BookOpenCheck, text: 'Repasa con tarjetas que vuelven justo antes de olvidarlas.' },
];

export function SignInPage({ next }: { next?: string }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <aside className="traces relative hidden flex-col justify-between overflow-hidden border-r border-line bg-surface-2 p-12 lg:flex">
        <Wordmark />
        <div className="flex max-w-md animate-enter flex-col gap-8">
          <h1 className="text-4xl font-semibold leading-tight">
            Tu segundo cerebro para <span className="bg-gradient-to-r from-accent to-fresh bg-clip-text text-transparent">electrónica de computadoras</span>.
          </h1>
          <ul className="flex flex-col gap-4">
            {POINTS.map(({ Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-muted">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface text-accent shadow-card">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span className="pt-1.5 text-sm">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted">MOSFETs, rieles, VRMs y diagnóstico de placas.</p>
      </aside>

      <main className="relative flex flex-col items-center justify-center gap-8 px-5 py-12">
        <div className="absolute right-4 top-4">
          <ThemeSwitch compact />
        </div>
        <div className="flex w-full max-w-sm animate-enter flex-col gap-8">
          <div className="flex flex-col gap-3">
            <span className="lg:hidden">
              <Wordmark />
            </span>
            <h2 className="text-2xl font-semibold">Entrar</h2>
            <p className="text-sm text-muted">Acceso solo por invitación. Usa el correo con el que te invitaron.</p>
          </div>
          <SignInForm next={next} />
        </div>
      </main>
    </div>
  );
}
