import type { E2EConfig } from 'e2e';

import { slowScreen } from './engine.ts';

// Every target runs the same test with the default 5 s assertionTimeout.
export default {
  targets: [
    { name: 'first-read-6s', engine: slowScreen({ firstRead: 6_000, laterReads: 50, readyAfter: 0 }), app: {} },
    { name: 'control-first-read-4s', engine: slowScreen({ firstRead: 4_000, laterReads: 50, readyAfter: 0 }), app: {} },
    { name: 'later-read-past-5s', engine: slowScreen({ firstRead: 3_000, laterReads: 3_000, readyAfter: 4_000 }), app: {} },
  ],
  workers: 1,
  retries: 0,
} satisfies E2EConfig;
