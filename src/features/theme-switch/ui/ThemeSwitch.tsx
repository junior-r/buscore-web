'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { setThemePreference, useTheme, type ThemePreference } from '@/shared/lib';

const OPTIONS: { value: ThemePreference; label: string; Icon: typeof Sun }[] = [
  { value: 'light', label: 'Claro', Icon: Sun },
  { value: 'dark', label: 'Oscuro', Icon: Moon },
  { value: 'system', label: 'Sistema', Icon: Monitor },
];

/** Segmented light / dark / system control. `compact` shows icons only. */
export function ThemeSwitch({ compact }: { compact?: boolean }) {
  const { preference } = useTheme();
  return (
    <div role="radiogroup" aria-label="Tema" className="inline-flex rounded-full border border-line bg-surface-2 p-0.5">
      {OPTIONS.map(({ value, label, Icon }) => {
        const on = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={on}
            title={label}
            onClick={() => setThemePreference(value)}
            className={`step inline-flex h-8 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium ${on ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'}`}
          >
            <Icon className="size-4" aria-hidden />
            {compact ? <span className="sr-only">{label}</span> : label}
          </button>
        );
      })}
    </div>
  );
}
