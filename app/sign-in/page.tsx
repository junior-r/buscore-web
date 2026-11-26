// Thin route: re-export the FSD page.
import { SignInPage } from '@/pages/sign-in';

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next, email } = await searchParams;
  return <SignInPage next={next} email={email?.slice(0, 254)} />;
}
