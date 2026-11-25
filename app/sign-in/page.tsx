// Thin route: re-export the FSD page.
import { SignInPage } from '@/pages/sign-in';

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <SignInPage next={next} />;
}
