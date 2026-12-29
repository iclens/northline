// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { Link, useNavigate } from "@tanstack/react-router";
import { useState, useRef } from "react";
import {
  money,
  parseAmount,
  payments,
  receipt,
  recipients,
  status,
  type Wallet,
} from "./wallet";
import { Mark, Rows } from "./ui";

type Props = { wallet: Wallet; refresh: () => Promise<boolean> };
export function Send({
  wallet,
  refresh,
  to,
  stale = false,
  decline = false,
}: { to: number; stale?: boolean; decline?: boolean } & Props) {
  const navigate = useNavigate();
  const [recipient, setRecipient] = useState(to);
  const [amount, setAmount] = useState(decline ? "1500" : "75");
  const [review, setReview] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const requestId = useRef("");
  const micros = parseAmount(amount);
  const invalid = !micros
    ? "Enter a positive amount with up to six decimal places."
    : wallet.balance === null
      ? "Balance unavailable. Refresh before sending."
      : micros > wallet.balance && !decline
        ? "Insufficient balance."
        : "";
  async function submit() {
    if (invalid || busy) return;
    if (!review) {
      setReview(true);
      return;
    }
    setBusy(true);
    setError("");
    requestId.current ||= crypto.randomUUID();
    const id = requestId.current;
    try {
      const result = await payments.pay({ id, micros, recipient }, stale);
      if ("offline" in result || "invalid" in result || "full" in result) {
        setError(
          "full" in result
            ? "This demo is full. Reset the sandbox to continue."
            : "Payment unavailable. Check your services.",
        );
        return;
      }
      if (await refresh())
        await navigate({ to: "/transactions/$id", params: { id } });
      else setError("Check transaction history before sending again.");
    } catch {
      setError(
        "No confirmation received. Check transaction history before retrying.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel narrow">
      <Link to="/">← Overview</Link>
      <h1>{review ? "Review payment" : "Send payment"}</h1>
      {(stale || decline) && (
        <p className="notice">
          {stale
            ? "Replay recent index pages"
            : "Test an insufficient balance decline"}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {!review ? (
          <>
            <label>
              Recipient
              <select
                value={recipient}
                onChange={(e) => setRecipient(Number(e.target.value))}
              >
                {recipients.map((name, i) => (
                  <option value={i} key={i}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Amount (ckUSDC)
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <p className="muted">
              Available ·{" "}
              {wallet.balance === null
                ? "Unavailable"
                : money(wallet.balance) + " ckUSDC"}
            </p>
          </>
        ) : (
          <>
            <div className="person">
              <Mark id={recipient} />
              {recipients[recipient]}
            </div>
            <p className="big">{money(micros)} ckUSDC</p>
          </>
        )}
        <p>This is a simulation. No tokens will move.</p>
        {(error || invalid) && <p role="alert">{error || invalid}</p>}
        <div className="actions">
          {review && !requestId.current && (
            <button
              type="button"
              className="secondary"
              onClick={() => setReview(false)}
            >
              Edit
            </button>
          )}
          <button disabled={busy || !!invalid}>
            {busy
              ? "Sending…"
              : review
                ? requestId.current
                  ? "Retry with the same ID"
                  : "Confirm payment"
                : "Review payment"}
          </button>
        </div>
      </form>
    </section>
  );
}

export function Transactions({ orders }: Wallet) {
  const [query, search] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(0);
  const matches = orders.filter(
    ({ request: r, result }) =>
      (filter === "all" || status(result) === filter) &&
      [
        r.id,
        recipients[r.recipient],
        receipt(result)?.block.toString() ?? "",
      ].some((s) => s.toLowerCase().includes(query.trim().toLowerCase())),
  );
  return (
    <>
      <h1>Transactions</h1>
      <section className="panel list">
        <div className="filters">
          <input
            type="search"
            value={query}
            aria-label="Search payments"
            placeholder="Search recipients, IDs or blocks"
            onChange={(e) => {
              search(e.target.value);
              setPage(0);
            }}
          />
          <select
            value={filter}
            aria-label="Filter by status"
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(0);
            }}
          >
            <option value="all">All statuses</option>
            {[...new Set(orders.map((o) => status(o.result)))]
              .sort()
              .map((key) => (
                <option key={key}>{key}</option>
              ))}
          </select>
        </div>
        <Rows items={matches.slice(page * 8, (page + 1) * 8)} />
        <div className="spread pagination">
          <span>{matches.length} payments</span>
          <div className="actions">
            <button
              className="secondary"
              disabled={!page}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <button
              className="secondary"
              disabled={(page + 1) * 8 >= matches.length}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </>
  );
}

export function Details({ wallet, refresh, id }: Props & { id: string }) {
  const order = wallet.orders.find((o) => o.request.id === id);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  if (!order)
    return (
      <section className="panel narrow">
        <h1>Payment not found</h1>
        <Link to="/transactions">All transactions</Link>
      </section>
    );
  const { result, request, at, acknowledged } = order;
  const slip = receipt(result);
  async function update() {
    setBusy(true);
    try {
      if (slip) await payments.acknowledge(id);
      else await payments.recover(id);
      const ok = await refresh();
      setMessage(
        ok ? "Record refreshed." : "Refresh to check the latest status.",
      );
    } catch {
      setMessage("Unable to check this payment. Try again later.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel narrow">
      <Link to="/transactions">← All transactions</Link>
      <h1>{slip ? "Payment receipt" : "Payment details"}</h1>
      <div className="spread">
        <div className="person">
          <Mark id={request.recipient} />
          {recipients[request.recipient]}
        </div>
        <span className={"badge " + status(result)}>{status(result)}</span>
      </div>
      <p className="big">{money(request.micros)} ckUSDC</p>
      <dl>
        <dt>Payment ID</dt>
        <dd>{id}</dd>
        <dt>Submitted</dt>
        <dd>{new Date(Number(at / 1000000n)).toLocaleString()}</dd>
        {(slip || "pending" in result) && (
          <>
            <dt>Block</dt>
            <dd>
              #{slip?.block ?? ("pending" in result && result.pending.block)}
            </dd>
          </>
        )}
      </dl>
      {"declined" in result && (
        <p>Insufficient balance. No funds were debited.</p>
      )}
      {"delayed" in result && (
        <p>The index replayed recent ledger entries to produce this receipt.</p>
      )}
      {"pending" in result && (
        <p>Settled. The receipt is still pending. Do not send again.</p>
      )}
      {"uncertain" in result && (
        <p>
          Settlement is unknown. Check the original payment without sending
          again.
        </p>
      )}
      {acknowledged ? (
        <p>✓ Receipt acknowledged</p>
      ) : (
        (slip || "pending" in result || "uncertain" in result) && (
          <button disabled={busy} onClick={update}>
            {busy ? "Checking…" : slip ? "Acknowledge receipt" : "Check status"}
          </button>
        )
      )}
      <p role="status">{message}</p>
    </section>
  );
}
