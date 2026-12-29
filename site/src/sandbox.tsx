// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { useState } from "react";
import { Send } from "./payments";
import { network, payments, status, type Wallet } from "./wallet";

function exampleError(): never {
  throw Error("Northline sandbox example");
}

export default function Sandbox({
  wallet,
  refresh,
}: {
  wallet: Wallet;
  refresh: () => Promise<boolean>;
}) {
  const [mode, choose] = useState("current");
  const [note, report] = useState("");
  const [busy, setBusy] = useState(false);
  const last = wallet.orders[0];
  async function repeat() {
    setBusy(true);
    try {
      const reply = await payments.pay(last.request, false);
      await refresh();
      report("Reused " + last.request.id + " · " + status(reply));
    } catch {
      report("No response received. Check the original payment.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h1>Developer sandbox</h1>
      <div className="sandbox">
        <div className="panel">
          <h2>Payment scenario</h2>
          <label>
            Index and ledger behavior
            <select value={mode} onChange={(e) => choose(e.target.value)}>
              <option value="current">Current cursor · one block</option>
              <option value="stale">
                Stale cursor · replay up to 16 blocks
              </option>
              <option value="decline">Insufficient balance</option>
            </select>
          </label>
          <button
            className="secondary"
            disabled={!last || busy}
            onClick={repeat}
          >
            Repeat last request ID
          </button>
          <h2>Browser errors</h2>
          <div className="actions">
            <button
              className="secondary"
              onClick={() => {
                try {
                  exampleError();
                } catch {
                  report("Handled the sample error.");
                }
              }}
            >
              Handled error
            </button>
            <button
              className="secondary"
              onClick={() => setTimeout(exampleError, 0)}
            >
              Unhandled error
            </button>
          </div>
          <p role="status">{note}</p>
          <details>
            <summary>Local services and failure drills</summary>
            <p>Payments · {network.gateway}</p>
            <p>Ledger · {wallet.services.ledger.toText()}</p>
            <p>Index · {wallet.services.tx_index.toText()}</p>
            <p>
              Run <code>npm run scenario -- index-down</code> in your terminal,
              then send a payment. Run <code>npm run scenario -- restore</code>{" "}
              and check its status.
            </p>
          </details>
        </div>
        <Send
          key={mode}
          to={0}
          wallet={wallet}
          refresh={refresh}
          stale={mode === "stale"}
          decline={mode === "decline"}
        />
      </div>
    </>
  );
}
