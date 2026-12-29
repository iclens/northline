// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { Link } from "@tanstack/react-router";
import type { Order } from "../generated/payments.js";
import { recipients, money, status } from "./wallet";

export function Brand() {
  return (
    <Link to="/" className="brand">
      <svg viewBox="0 0 35 27" aria-hidden="true">
        <path
          fill="currentColor"
          d="M0 26 14 1h7L7 26zm11 0L25 1h7L18 26zm11 0 7-13 6 13z"
        />
      </svg>{" "}
      Northline
    </Link>
  );
}

export function Mark({ id }: { id: number }) {
  return (
    <span aria-hidden="true" className={"mark m" + id}>
      <svg viewBox="0 0 32 32" fill="currentColor">
        {id === 0 ? (
          <>
            {Array.from({ length: 8 }, (_, i) => (
              <ellipse
                key={i}
                cx="16"
                cy="8"
                rx="3"
                ry="6"
                transform={"rotate(" + i * 45 + " 16 16)"}
              />
            ))}
          </>
        ) : id === 1 ? (
          <path d="M3 9 16 2l13 7-13 7zM3 16l5-3 8 5 8-5 5 3-13 7zM3 23l5-3 8 5 8-5 5 3-13 7z" />
        ) : (
          <path d="M3 3h26c0 8-5 12-13 12H3zm0 14h13c0 8-5 12-13 12zm15 0h11v12H18z" />
        )}
      </svg>
    </span>
  );
}
export function Contacts() {
  return (
    <div className="contacts">
      {recipients.map((name, i) => (
        <Link key={i} to="/send" search={{ to: i }}>
          <Mark id={i} />
          <strong>{name}</strong>
          <span aria-hidden="true">↗</span>
        </Link>
      ))}
    </div>
  );
}

export function Rows({ items }: { items: Order[] }) {
  if (!items.length) return <p className="muted">No matching payments.</p>;
  return (
    <div className="rows">
      <div className="row labels">
        <span>Recipient</span>
        <span>Date & time</span>
        <span>Status</span>
        <span>Amount</span>
      </div>
      {items.map(({ request: r, at, result, acknowledged }) => (
        <Link
          className="row"
          key={r.id}
          to="/transactions/$id"
          params={{ id: r.id }}
        >
          <span className="person">
            <Mark id={r.recipient} />
            <strong>{recipients[r.recipient]}</strong>
          </span>
          <time dateTime={new Date(Number(at / 1000000n)).toISOString()}>
            {new Date(Number(at / 1000000n)).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </time>
          <span>
            <span className={"badge " + status(result)}>{status(result)}</span>
            {acknowledged && <span aria-label="Acknowledged"> ✓</span>}
          </span>
          <strong>
            {money(r.micros)} <small>ckUSDC</small>
          </strong>
          <span aria-hidden="true">›</span>
        </Link>
      ))}
    </div>
  );
}
