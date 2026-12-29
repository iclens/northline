// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { icp, localNetwork, mappings } from "./network.mjs";
import { execFileSync } from "node:child_process";
import { Principal } from "@icp-sdk/core/principal";
import { Actor, HttpAgent } from "@icp-sdk/core/agent";
import { idlFactory } from "../site/generated/payments.js";

if (process.env.NORTHLINE_TARGET)
  throw Error("Unset NORTHLINE_TARGET before starting locally");
try {
  icp("network", "status", "local", "--json");
} catch {
  console.log(icp("network", "start", "local", "-d"));
}
const { host, rootKey } = localNetwork();
console.log(icp("deploy", "ledger", "tx_index", "payments", "-e", "local"));
const { ledger, tx_index, payments } = mappings();
const principal = (id) => 'principal "' + Principal.fromText(id).toText() + '"';
const agent = await HttpAgent.create({
  host,
  rootKey: Uint8Array.from(rootKey),
  retryTimes: 0,
});
const app = Actor.createActor(idlFactory, { agent, canisterId: payments });
function configure(name, method, args) {
  const result = icp(
    "canister",
    "call",
    name,
    method,
    args,
    "--candid",
    name + "/" + name + ".did",
    "-e",
    "local",
    "--json",
  );
  if (JSON.parse(result).response_candid !== "(true)")
    throw Error("Check the existing " + name + " destinations");
}
configure("ledger", "configure", "(" + principal(payments) + ")");
configure(
  "tx_index",
  "configure",
  "(" + principal(payments) + "," + principal(ledger) + ")",
);
if (!(await app.serving()).length)
  configure(
    "payments",
    "route",
    "(null,record{ledger=" +
      principal(ledger) +
      ";tx_index=" +
      principal(tx_index) +
      "})",
  );
const [route] = await app.serving();
if (route?.ledger.toText() !== ledger || route?.tx_index.toText() !== tx_index)
  throw Error("Payments has a different route");

if (!(await app.history()).length) {
  const amounts = [15, 22, 10, 35, 18, 8, 66, 21, 30, 12, 48, 75];
  for (const [i, amount] of amounts.entries()) {
    const result = await app.pay(
      {
        id: "demo-" + (i + 1),
        recipient: (i + 1) % 3,
        micros: amount * 1000000,
      },
      false,
    );
    if (!("confirmed" in result))
      throw Error("Could not prepare sample payment " + (i + 1));
  }
}
execFileSync("npm", ["run", "build"], { stdio: "inherit" });
console.log(icp("deploy", "wallet", "-e", "local"));
console.log("Northline local gateway", host, mappings());
