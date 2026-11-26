// Thin route: re-export the FSD page.
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { InvitePage } from '@/pages/invite';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('invite');
  return { title: t('metaTitle'), robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <InvitePage token={token} />;
}
