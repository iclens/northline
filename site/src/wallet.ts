// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { Actor, HttpAgent } from "@icp-sdk/core/agent";
import {
  idlFactory,
  type _SERVICE as Payments,
  type Payment,
} from "../generated/payments.js";
import {
  idlFactory as ledgerFactory,
  type _SERVICE as Ledger,
} from "../generated/ledger.js";

export const network = import.meta.env.NORTHLINE;
export const recipients = ["Studio North", "Fieldwork", "Forma Labs"];
export const unit = 1_000_000;
export const money = (micros: number) =>
  (micros / unit).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
export const settled = (value: Payment) =>
  "confirmed" in value || "delayed" in value || "pending" in value;
export const status = (value: Payment) => Object.keys(value)[0];
export const receipt = (value: Payment) =>
  "confirmed" in value
    ? value.confirmed
    : "delayed" in value
      ? value.delayed
      : null;
export function parseAmount(text: string) {
  if (!/^\d{1,4}(\.\d{1,6})?$/.test(text)) return 0;
  const [whole, fraction = ""] = text.split(".");
  const amount = Number(whole) * unit + Number(fraction.padEnd(6, "0"));
  return amount <= 0xffffffff ? amount : 0;
}

const agent = HttpAgent.createSync({
  host: network.host,
  rootKey: network.rootKey && Uint8Array.from(network.rootKey),
  retryTimes: 0,
});
export const payments = Actor.createActor<Payments>(idlFactory, {
  agent,
  canisterId: network.gateway,
});
export async function snapshot() {
  const [[services], orders] = await Promise.all([
    payments.serving(),
    payments.history(),
  ]);
  if (!services) throw Error("No payment route");
  const ledger = Actor.createActor<Ledger>(ledgerFactory, {
    agent,
    canisterId: services.ledger,
  });
  const balance = await ledger
    .balance()
    .then(Number)
    .catch(() => null);
  return { orders, balance, services };
}
export type Wallet = Awaited<ReturnType<typeof snapshot>>;
