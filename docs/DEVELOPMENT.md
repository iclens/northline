# Local development

Run commands from the repository root. Start with the [README](../README.md). Use one working directory per independent ledger. Dependency downloads and toolchain setup can need internet access. Application requests in local mode use the managed network on loopback.

| Command | Result |
| --- | --- |
| `npm run local` | Prepare the network, seed an empty account and start Vite on port 5173. |
| `npm run local:prepare` | Start or reuse the network, upgrade the backends and sync the local wallet. No Vite server. |
| `npm run dev` | Run Vite against the already prepared network. |
| `npm run local:stop` | Stop the background ICP network. Stop Vite separately with Ctrl+C. |
| `npm run local:reset` | Archive this project's local network and IDs in an ignored `.build/local-backup-*` directory and initialize a new account. Stop Vite first and restart it afterward. |
| `npm run build` | Compile the local wallet to `site/dist-local` using the active gateway, network root key and Payments mapping. |
| `npm run bindings` | Compile Payments and generate the JS factories and TS declarations from the three Candid files with didc 0.6.2. |

Use the same ICP CLI identity across runs. If a local setup reports a different route, check `icp network status local --json` and `.icp/cache/mappings/local.ids.json`. Do not replace a route or reinstall a canister to fix a configuration mismatch. For a new, independent demo, use reset. Backups and tool output are ignored by Git. A reset does not clear browser preferences.

Development uses the root `icp.yaml` and a dynamic gateway port. A network restart can change the port and root key. Run `npm run local` again after stopping the network. The local script verifies the gateway before setup and reads back the payment route. If port 5173 is occupied, stop the other dev server or use `npm run dev -- --port 5174` after preparation.

## Interfaces and builds

Keep the canonical Rust contracts in `ledger/ledger.did` and `tx_index/tx_index.did`. The two Rust contract tests compare the exported services against those files. Edit the Motoko actor directly, regenerate with `npm run bindings` and commit the Candid and generated files together. Set `DIDC` to an executable path if needed. Mops installs its own compiler, so no separate moc environment variable is needed.

The two original explicit browser build commands remain available for an existing compatible Payments ID.

```bash
npm run build -- ordinary PAYMENTS_CANISTER_ID
npm run build -- engine PAYMENTS_CANISTER_ID
```

Both replace `site/dist`, target the public gateway and omit the developer sandbox. They do not deploy anything. The separate `site/icp.yaml` points at that directory. Use the root configuration for all local work. The Ledger drill methods require its explicit Rust `sandbox` feature, enabled in the local recipe only.
