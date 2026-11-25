/** Query defaults shared by the browser and server QueryClients. */
export const queryDefaults = {
  staleTime: 30_000,
  retry: 2,
  // Never poll from hidden tabs; job views opt in to smart polling per state (Phase 1).
  refetchIntervalInBackground: false,
  refetchOnWindowFocus: true,
} as const;
