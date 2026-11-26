import { BookOpenCheck, Bot, FolderTree, Home, Lightbulb, MessageCircleQuestion, ShieldCheck, Smartphone, Upload, type LucideIcon } from 'lucide-react';

export interface NavItem {
  readonly href: string;
  /** Key under `nav.items`. */
  readonly label: NavItemKey;
  readonly Icon: LucideIcon;
  /** Permission the viewer needs to see the link (the backend enforces it anyway). */
  readonly needs?: string;
  /** Shown in the phone's bottom bar (max 4; the rest live in "Más"). */
  readonly tab?: boolean;
}

export type NavItemKey = 'home' | 'concepts' | 'study' | 'ask' | 'catalog' | 'upload' | 'downloads' | 'review' | 'ai';

export interface NavGroup {
  /** Key under `nav.groups`. */
  readonly label: 'study' | 'content' | 'admin';
  readonly items: readonly NavItem[];
}

export const NAV: readonly NavGroup[] = [
  {
    label: 'study',
    items: [
      { href: '/', label: 'home', Icon: Home, tab: true },
      { href: '/concepts', label: 'concepts', Icon: Lightbulb, tab: true },
      { href: '/study', label: 'study', Icon: BookOpenCheck, needs: 'study:use', tab: true },
      { href: '/ask', label: 'ask', Icon: MessageCircleQuestion, tab: true },
    ],
  },
  {
    label: 'content',
    items: [
      { href: '/catalog', label: 'catalog', Icon: FolderTree, needs: 'content:read' },
      { href: '/upload', label: 'upload', Icon: Upload, needs: 'audio:upload' },
      { href: '/downloads', label: 'downloads', Icon: Smartphone, needs: 'apk:download' },
    ],
  },
  {
    label: 'admin',
    items: [
      { href: '/admin/concepts', label: 'review', Icon: ShieldCheck, needs: 'system:read' },
      { href: '/admin/ai', label: 'ai', Icon: Bot, needs: 'system:read' },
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
