import {
  browserSupportsWebAuthn,
  startAuthentication,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from '@simplewebauthn/browser';
import { useSyncExternalStore } from 'react';

/** WebAuthn options as the backend sends them (opaque JSON with a base64url challenge). */
type CeremonyOptions = Record<string, unknown>;

function checked(options: CeremonyOptions): CeremonyOptions {
  if (typeof options.challenge !== 'string' || options.challenge === '') throw new Error('Invalid WebAuthn options');
  return options;
}

const noSubscription = () => () => {};

/** Whether this browser can use passkeys; false during server rendering. */
export const usePasskeySupport = (): boolean => useSyncExternalStore(noSubscription, browserSupportsWebAuthn, () => false);

/** Asks the device (Windows Hello, Touch ID, phone screen lock, security key) to create a passkey. */
export const createPasskey = (options: CeremonyOptions) =>
  startRegistration({ optionsJSON: checked(options) as unknown as PublicKeyCredentialCreationOptionsJSON });

/** Asks the device for one of this site's passkeys (the user picks the account). */
export const getPasskey = (options: CeremonyOptions) =>
  startAuthentication({ optionsJSON: checked(options) as unknown as PublicKeyCredentialRequestOptionsJSON });

/** The user closed the system prompt or it timed out: not an error worth a toast. */
export const isPasskeyCancelled = (error: unknown): boolean => {
  // DOMException is not an Error subclass in every environment, so check the name only.
  const name = typeof error === 'object' && error !== null && 'name' in error ? error.name : undefined;
  return name === 'NotAllowedError' || name === 'AbortError';
};

/** A readable default name for a new passkey on this device. */
export function defaultPasskeyName(userAgent: string): string {
  if (/Windows/i.test(userAgent)) return 'Windows Hello';
  if (/iPhone|iPad/i.test(userAgent)) return 'iPhone / iPad';
  if (/Mac OS X/i.test(userAgent)) return 'Mac (Touch ID)';
  if (/Android/i.test(userAgent)) return 'Android';
  if (/Linux/i.test(userAgent)) return 'Linux';
  return 'Passkey';
}
