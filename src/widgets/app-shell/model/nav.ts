import { BookOpenCheck, Bot, Home, Lightbulb, MessageCircleQuestion, ShieldCheck, Smartphone, Upload, type LucideIcon } from 'lucide-react';

export interface NavItem {
  readonly href: string;
  readonly label: string;
  readonly Icon: LucideIcon;
  /** Permission the viewer needs to see the link (the backend enforces it anyway). */
  readonly needs?: string;
  /** Shown in the phone's bottom bar (max 4; the rest live in "Más"). */
  readonly tab?: boolean;
}

export interface NavGroup {
  readonly label: string;
  readonly items: readonly NavItem[];
}

export const NAV: readonly NavGroup[] = [
  {
    label: 'Estudiar',
    items: [
      { href: '/', label: 'Inicio', Icon: Home, tab: true },
      { href: '/concepts', label: 'Conceptos', Icon: Lightbulb, tab: true },
      { href: '/study', label: 'Repasar', Icon: BookOpenCheck, needs: 'study:use', tab: true },
      { href: '/ask', label: 'Preguntar', Icon: MessageCircleQuestion, tab: true },
    ],
  },
  {
    label: 'Contenido',
    items: [
      { href: '/upload', label: 'Subir clase', Icon: Upload, needs: 'audio:upload' },
      { href: '/downloads', label: 'App Android', Icon: Smartphone, needs: 'apk:download' },
    ],
  },
  {
    label: 'Administración',
    items: [
      { href: '/admin/concepts', label: 'Revisión', Icon: ShieldCheck, needs: 'system:read' },
      { href: '/admin/ai', label: 'Uso de IA', Icon: Bot, needs: 'system:read' },
    ],
  },
];


export function visibleNav(permissions: readonly string[]): NavGroup[] {
  return NAV.map((g) => ({ ...g, items: g.items.filter((i) => !i.needs || permissions.includes(i.needs)) })).filter((g) => g.items.length > 0);
}

export function isActive(href: string, pathname: string): boolean {
  if (href === '/') return pathname === '/' || pathname.startsWith('/sessions') || pathname.startsWith('/search');
  return pathname === href || pathname.startsWith(`${href}/`);
}
