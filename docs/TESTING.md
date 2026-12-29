# Verification and recovery drills

## Automated checks

| Command | Coverage |
| --- | --- |
| `npm test` | Build and exercise three canisters on a transient PocketIC instance, including duplicates, declines, recovery and upgrades. |
| `npm run check` | TypeScript, PocketIC tests and both explicit wallet builds. Check the ordinary ledger and browser artifacts for accidental drill inclusion. |
| `npm run test:e2e` | Use Chromium with a separate local ICP project and the deployed wallet. Check the payment journey, phone layout, settings, replay, duplicates, browser errors and recovery. Block and fail on external browser requests. |

Run `npx --no playwright install chromium` first. Linux CI also installs system dependencies. A preinstalled PocketIC 16.1.0 executable can be selected with `POCKET_IC_BIN` if package install scripts are disabled. CI additionally runs rustfmt, Clippy and the exported Candid contract tests.

## Controlled scenarios

Use only the shared local demo. The browser's **Developer sandbox** can replay a stale cursor, submit a decline, repeat the latest ID and raise handled or unhandled sample errors. The unhandled error is expected to appear in the browser console. To test abandonment, leave the review page before confirming and check that no new record appears.

Use a second terminal at the project root for controller operations. Restore services after each drill.

| Command | Action and expected outcome |
| --- | --- |
| `npm run scenario -- index-down` | Send a small payment. The balance decreases once and the receipt stays pending. Restore the index and choose **Check status**. |
| `npm run scenario -- lost-reply` | The next settlement commits, then the ledger deliberately drops the reply by trapping after an await. Check the uncertain payment to recover the existing receipt. |
| `npm run scenario -- ledger-down` | Open the send form before stopping Ledger. Submit to exercise an uncertain result. On a fresh load the balance is unavailable and submission is disabled. A missing decision stays uncertain after restore. |
| `npm run scenario -- trap` | Trigger a controller-only test trap. The command checks for the expected rejection. |
| `npm run scenario -- restore` | Start both services and disarm the lost-reply drill. Refresh the browser. |

## Repeatable baseline

Start with a fresh project or use the documented reset. Record the initial 12 orders and 640 ckUSDC balance. For each additional test, compare the ledger balance, the number of unique payment IDs, payment status, block and acknowledgement. Keep the 12 seed records separate when comparing run totals. Duplicate requests, receipt checks, declines and acknowledgements must not add another debit.

Use a separate branch or worktree and a new network for experiments. Reuse the same amounts and scenario order. Do not copy ignored network state between checkouts.
