import { SignInForm } from '@/features/auth';

export function SignInPage({ next }: { next?: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">BusCore</h1>
        <p className="text-sm text-zinc-500">Acceso solo por invitación.</p>
      </div>
      <SignInForm next={next} />
    </main>
  );
}
