# Northline

A simulated payment desk on the Internet Computer. Payments (Motoko) calls a Rust ledger and a Rust transaction index. A stale cursor replays a batch of blocks before returning a receipt. No tokens move.

## Local check

Use Node 24.22.2, Rust with the wasm32-unknown-unknown target, moc 2.0.0 on PATH and Motoko core 2.6.2. Set MOPS_CORE to the absolute path of the core package's src directory and POCKET_IC_BIN to the PocketIC 16.1.0 executable.

    npm ci --ignore-scripts
    npm test

The test compiles all three canisters, installs them on a temporary PocketIC instance, sets the payment route and checks confirmed, delayed and declined payments. It also builds the browser client against the temporary payments ID. The instance stops when the test ends.

## Browser build

For an existing deployment, call route on Payments as its controller with the expected current route (empty on first setup) and the ledger and tx_index principals. Verify serving before use. Build the client for that Payments principal with either command.

    npm run build -- engine PAYMENTS_CANISTER_ID
    npm run build -- ordinary PAYMENTS_CANISTER_ID

The build replaces site/dist. The browser uses the public Internet Computer gateway. Building does not install or upgrade any canister. Do not use this sample for real payments.
