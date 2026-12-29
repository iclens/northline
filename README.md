# Northline

Northline is a local payment desk on the Internet Computer. Review and send simulated ckUSDC payments, search the ledger history and resolve missing receipts. No tokens move. Everyone using the demo shares one test account. Use synthetic data only.

![Northline payment desk showing the simulated balance and recent payments](docs/overview.png)

## Start locally

Use Node 24.22.2, npm 11, [rustup](https://rustup.rs/), ICP CLI 1.8.0 and Mops 3.8.0 on macOS or Linux. The repository pins Rust 1.99.1, the Wasm target, Motoko 2.0.0, Core 2.6.2 and PocketIC 16.1.0. For a new environment with Node and rustup installed, clone the repository and start the desk.

```bash
git clone https://github.com/iclens/northline.git
cd northline
npm install --global @icp-sdk/icp-cli@1.8.0 ic-mops@3.8.0
rustup show active-toolchain
npm ci
npm run local
```

Open [the local desk](http://127.0.0.1:5173). The first run downloads build tools and packages, starts a project-specific loopback network, builds and installs the three backend canisters, configures their routes and publishes the wallet to a local asset canister. It also starts Vite. Subsequent runs reuse the local network state. The terminal prints the wallet URL, gateway and IDs.

The opening balance is 1,000 ckUSDC. Twelve sample payments settle for a total of 360, leaving **640 ckUSDC**. The payments go through the same methods as browser submissions.

1. Choose **Send payment**, enter 5 ckUSDC and review the recipient and amount.
2. Confirm, open the receipt, then acknowledge it. Reload and verify the acknowledgement and the new balance of 635.
3. Open **Developer sandbox** and repeat the last request ID. The balance stays at 635.
4. Try **Insufficient balance** to record a decline, or replay a stale index cursor to compare receipt processing.

Stop Vite with Ctrl+C. Run `npm run local:stop` to stop the local network without deleting its records. See [local development](docs/DEVELOPMENT.md) for reset, builds and troubleshooting.

## Check the app

```bash
npm run check
npx --no playwright install chromium
npm run test:e2e
```

The browser tests create a separate temporary network. They leave the interactive account alone. See [testing and recovery drills](docs/TESTING.md) and [architecture](docs/ARCHITECTURE.md).

## Scope

Northline is a single shared sandbox. It has no custody, authentication or real token integration. Keep it on your own machine. It is an application fixture for local development and testing.

See [Contributing](CONTRIBUTING.md) for changes and bug reports. Report security issues [privately](SECURITY.md).

## License

Copyright 2026 Emmanuel Chibuogwu. Northline is licensed under the [Apache License 2.0](LICENSE). Third-party dependencies retain their own licenses.
