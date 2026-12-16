# e2e repro: an expect can fail after 0 reads

A minimal reproduction for [e2e](https://github.com/e2e-inc/e2e). It needs no
device, browser or app.

When the first read of the screen takes longer than `assertionTimeout` (5 s by
default), `toBeVisible()` fails without ever having seen the screen, even if
the element was there all along:

```text
ACTION_FAILED: operation timed out: getByText("Ready")
  - expect gave up after 0 reads in 5.0s
```

On a real device this happens right after an app launch, when the first read of
the accessibility tree is slow. We saw it on an iOS simulator with
`@e2e-dev/mobile` 0.13.1, and e2e's own MAUI example hit it in
[e2e-inc/e2e#1920](https://github.com/e2e-inc/e2e/pull/1920).

## How it works

`engine.ts` is a small engine with a pretend screen that shows the text
"Ready". Each read takes a set time, and a read that needs more than the
`timeoutMs` it is given fails with `OPERATION_TIMEOUT`, as the engine contract
asks ("bound each call by that budget yourself").

`tests/zero-reads.e2e.ts` is one line, `expect(getByText('Ready')).toBeVisible()`,
and runs on three targets:

| Target | First read | Later reads | "Ready" shows | Result |
|---|---|---|---|---|
| `first-read-6s` | 6 s | 50 ms | from the start | **fails at 5.0 s, after 0 reads** |
| `control-first-read-4s` | 4 s | 50 ms | from the start | passes |
| `later-read-past-5s` | 3 s | 3 s | after 4 s | passes at 6.1 s |

The last target shows that e2e already lets a read run past the deadline, by as
long as the slowest read so far. The first read gets no such allowance, because
there is nothing to compare it with yet.

## Run it

Requires [Bun](https://bun.sh) and Node.js 24.8 or later.

```sh
bun install
bun run test --trace on
```

The results are the same in every run, on e2e 0.26.1 and on `main` at
`3339660`. `main` has a different engine contract; to run the repro there, copy
`main/engine.ts` over `engine.ts`.
