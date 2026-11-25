import fsd from '@feature-sliced/steiger-plugin';
import { defineConfig } from 'steiger';

// Feature-Sliced Design rules for src/. Runs in CI (`pnpm lint:fsd`).
export default defineConfig([
  ...fsd.configs.recommended,
  {
    // Phase 0 has single-use slices on purpose (they are the first of their layer).
    rules: { 'fsd/insignificant-slice': 'off' },
  },
]);
