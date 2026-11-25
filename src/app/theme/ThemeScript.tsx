import { THEME_BOOT_SCRIPT } from '@/shared/config';

/** Sets <html data-theme> before first paint so the page never flashes the wrong theme. */
export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />;
}
