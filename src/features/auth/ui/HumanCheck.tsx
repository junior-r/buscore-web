'use client';

import { useQuery } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { Turnstile, type TurnstileHandle } from '@/shared/ui';
import { authConfigQuery } from '../api/auth-config';

/**
 * Turnstile state for a public form: `ready` once there is a token (or no CAPTCHA is configured),
 * `token` to send as `captchaToken`, `reset()` after each attempt (tokens are single use).
 */
export function useHumanCheck() {
  const config = useQuery(authConfigQuery());
  const siteKey = config.data?.turnstileSiteKey ?? null;
  const [token, setToken] = useState<string | null>(null);
  const handle = useRef<TurnstileHandle>(null);
  const reset = useCallback(() => handle.current?.reset(), []);
  const widget = siteKey ? <Turnstile ref={handle} siteKey={siteKey} onToken={setToken} /> : null;
  return { ready: config.isSuccess && (!siteKey || token !== null), token: token ?? undefined, reset, widget, loading: config.isPending };
}
