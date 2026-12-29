// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { Link } from "@tanstack/react-router";
import { Contacts, Rows } from "./ui";
import { money, settled, type Wallet } from "./wallet";

function Terrain() {
  return (
    <svg
      className="terrain"
      viewBox="0 0 580 240"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
    >
      {Array.from({ length: 38 }, (_, i) => (
        <path
          key={i}
          stroke="currentColor"
          strokeWidth="1.1"
          d={`M-30 ${175 + i * 3} Q85 ${246 + i * 3} 156 ${190 + i * 3} T278 ${148 + i * 3.4} C410 ${178 + i * 4} 406 ${-44 + i * 4} 625 ${18 + i * 5}`}
        />
      ))}
    </svg>
  );
}

export function Overview({ balance, orders }: Wallet) {
  const sent = orders.filter((o) => settled(o.result));
  const volume = sent.reduce((total, o) => total + o.request.micros, 0);
  const unresolved = orders.filter(
    ({ result }) =>
      "pending" in result || "processing" in result || "uncertain" in result,
  );
  const recent = sent.slice(0, 12).reverse();
  const max = Math.max(1, ...recent.map((o) => o.request.micros));
  return (
    <>
      <div className="title">
        <h1>Overview</h1>
        <Link className="button" to="/send" search={{ to: 0 }}>
          Send payment <span aria-hidden="true">↗</span>
        </Link>
      </div>
      {unresolved.length > 0 && (
        <p className="notice" role="status">
          {unresolved.length}{" "}
          {unresolved.length === 1 ? "payment needs" : "payments need"} review.{" "}
          <Link
            to="/transactions/$id"
            params={{ id: unresolved[0].request.id }}
          >
            Check latest status →
          </Link>
        </p>
      )}
      <div className="grid">
        <section className="panel card">
          <Terrain />
          <div className="spread">
            <span>Available balance</span>
            <span className="chip">Demo wallet</span>
          </div>
          <div className="balance">
            {balance === null ? "Unavailable" : money(balance)}{" "}
            <span>ckUSDC</span>
          </div>
          <div className="account">Northline &nbsp; / &nbsp; Main account</div>
        </section>
        <section className="panel volume">
          <div className="spread">
            <h2>Total sent</h2>
            <span className="muted">All time</span>
          </div>
          <p className="big">
            {money(volume)} <small>ckUSDC</small>
          </p>
          <div className="bars" aria-hidden="true">
            {recent.map(({ request: r }) => (
              <div
                key={r.id}
                title={money(r.micros)}
                style={{ height: Math.max(6, (100 * r.micros) / max) + "%" }}
              />
            ))}
          </div>
          <span className="muted">
            {sent.length} settled · Last {recent.length} shown
          </span>
        </section>
        <section className="panel">
          <div className="spread">
            <h2>Quick send</h2>
            <Link to="/recipients">View all</Link>
          </div>
          <Contacts />
        </section>
      </div>
      <section className="panel list">
        <div className="spread">
          <h2>Recent payments</h2>
          <Link to="/transactions">All transactions →</Link>
        </div>
        <Rows items={orders.slice(0, 5)} />
      </section>
    </>
  );
}
