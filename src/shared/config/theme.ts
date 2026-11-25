/** Theme storage key and the boot script (no React: safe to import from server components). */
export const THEME_STORAGE_KEY = 'buscore-theme';

/**
 * Runs inline in <head> before first paint (no flash of the wrong theme). Kept as a string so the
 * app layer can render it without bundling this module into the head.
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var p=localStorage.getItem('${THEME_STORAGE_KEY}');var d=p==='dark'||((!p||p==='system')&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}})();`;
