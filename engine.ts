import { setTimeout as sleep } from 'node:timers/promises';

import { defineEngine, ENGINE_SPI_VERSION, EngineError, resolveExpression, type SemanticNode } from 'e2e/engine';

interface SlowScreen {
  /** How long the first read of the screen takes, in ms. */
  firstRead: number;
  /** How long every later read takes. */
  laterReads: number;
  /** When the text "Ready" shows up, counted from the start of the test. */
  readyAfter: number;
}

/** An engine with no app behind it: a screen that shows "Ready", and reads that take a set time. */
export function slowScreen({ firstRead, laterReads, readyAfter }: SlowScreen) {
  let reads = 0;
  let startedAt = 0;
  return defineEngine({
    name: 'slow-screen',
    version: '1.0.0',
    spiVersion: ENGINE_SPI_VERSION,
    platform: 'fake',
    async startAttempt() {
      reads = 0;
      startedAt = Date.now();
    },
    async observe() {
      return { root: screenNow(startedAt, readyAfter), viewport: { width: 390, height: 844 } };
    },
    async locate(expression, { signal, timeoutMs }) {
      reads += 1;
      const readMs = reads === 1 ? firstRead : laterReads;
      await sleep(Math.min(readMs, timeoutMs), undefined, { signal });
      // The engine contract: "bound each call by that budget yourself".
      if (readMs > timeoutMs) {
        throw new EngineError('OPERATION_TIMEOUT', `read ${reads} needs ${readMs} ms, got ${timeoutMs} ms`, { retryable: false });
      }
      return resolveExpression(expression, [screenNow(startedAt, readyAfter)]);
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
