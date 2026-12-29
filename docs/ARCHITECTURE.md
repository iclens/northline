# Architecture

The browser uses React, TypeScript, TanStack Router and the ICP SDK. Hash routes keep deep links working when served by the asset canister. A generated Candid interface connects each client to its canister.

```mermaid
flowchart LR
    W[Wallet in browser] -->|Submit, review, recover| P[Payments · Motoko]
    W -->|Read balance| L[Ledger · Rust]
    P -->|Transfer or check decision| L
    P -->|Index receipt| I[Transaction index · Rust]
    I -->|Read blocks| L
```

| Component | State and responsibility |
| --- | --- |
| Wallet | Displays orders and reads the balance directly from Ledger. Keeps optional analytics preferences and reduced motion in browser storage. |
| Payments (Motoko) | Owns the destination pair, ordered history, payment results and receipt acknowledgements. Reserves request IDs before the first inter-canister call. |
| Ledger (Rust) | Owns the balance, immutable decisions and sequential blocks. Accepts transfers only from the configured Payments principal. |
| Transaction index (Rust) | Reads pages of committed ledger IDs. Stores an idempotent block-to-ID lookup. Only Payments may request an index update. |

## Payment lifecycle

The wallet uses integer millionths of a simulated ckUSDC. A positive Nat32 amount, a recipient code and a request ID identify the payment. The wallet creates an ID at confirmation and reuses it on explicit retry. The same ID with different details is invalid. The ledger independently checks the ID before any debit.

- A confirmed payment has a ledger block and a current index entry.
- A delayed payment settled successfully after a replay. Replay reads up to 16 actual ledger entries in batches of four. A current lookup requests one entry. Delay is a processing path, with no fixed latency guarantee.
- A decline records the decision without issuing a block or calling the index.
- Pending means the ledger settled and the receipt needs indexing. Uncertain means the caller lacks a definitive settlement result. Processing means a call is still in flight.
- Recovery asks Ledger for the original decision and repairs the index when possible. It never calls transfer. If no decision can be confirmed, the result stays uncertain.
- Acknowledgement is independent of settlement. It succeeds once for a confirmed or delayed receipt.

The balance and history are separate reads. Refresh after a concurrent payment or recovery to see both changes. An uncertain transfer may already have reduced the balance before the history confirms it.

## Boundaries

Payments stores at most 500 requests, including the demo payments. This keeps full-history reads, search and pagination bounded. Ledger and Index serialize their bounded state to stable memory at upgrade. Payments retains actor state with Motoko enhanced orthogonal persistence. The application preserves state across upgrades of this version. Migrating a deployed copy of the earlier stateless fixture is outside this local project.

The controller configures the destination principals. Every visitor can use the same test account and see its history. Do not enter real information. There are no analytics clients or collection endpoints. Privacy preferences only affect local browser state.
