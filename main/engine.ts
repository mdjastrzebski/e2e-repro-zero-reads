import { setTimeout as sleep } from 'node:timers/promises';

import { defineEngine, resolveExpression, type SemanticNode } from 'e2e/engine';

interface SlowScreen {
  /** How long the first read of the screen takes, in ms. */
  firstRead: number;
  /** How long every later read takes. */
  laterReads: number;
  /** When the text "Ready" shows up, counted from the start of the test. */
  readyAfter: number;
}

/**
 * ../engine.ts for e2e's `main`, whose engine contract differs from 0.26.1's.
 * Copy it over ../engine.ts to run the repro there.
 */
export function slowScreen({ firstRead, laterReads, readyAfter }: SlowScreen) {
  return defineEngine({
    name: 'slow-screen',
    version: '1.0.0',
    platform: 'fake',
    async start() {
      return {
        async launch() {
          const startedAt = Date.now();
          let reads = 0;
          return {
            async observe() {
              return { root: screenNow(startedAt, readyAfter), viewport: { width: 390, height: 844 } };
            },
            async locate(expression, { signal }) {
              reads += 1;
              const readMs = reads === 1 ? firstRead : laterReads;
              try {
                await sleep(readMs, undefined, { signal });
              } catch {
                // On main the signal aborts when the read's budget runs out; its reason says so.
                throw signal.reason;
              }
              return resolveExpression(expression, [screenNow(startedAt, readyAfter)]);
            },
            async dispose() {},
          };
        },
        async dispose() {},
      };
    },
  });
}

function screenNow(startedAt: number, readyAfter: number): SemanticNode {
  const ready = Date.now() - startedAt >= readyAfter;
  return {
    ref: { id: 'root', revision: '' },
    role: 'window',
    rect: { x: 0, y: 0, width: 390, height: 844 },
    children: ready
      ? [{ ref: { id: 'ready', revision: '' }, role: 'text', text: 'Ready', rect: { x: 16, y: 100, width: 100, height: 20 } }]
      : [],
  };
}
