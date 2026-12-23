// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import "./desk.css";
import { Actor, HttpAgent } from "@icp-sdk/core/agent";

const config = import.meta.env.NORTHLINE;
const el = (id) => document.getElementById(id);
const service = ({ IDL: I }) =>
  I.Service({
    serving: I.Func(
      [],
      [I.Opt(I.Record({ tx_index: I.Principal, ledger: I.Principal }))],
      ["query"],
    ),
    pay: I.Func(
      [I.Nat32, I.Bool],
      [
        I.Variant({
          confirmed: I.Record({ block: I.Nat32, micros: I.Nat64 }),
          delayed: I.Record({ block: I.Nat32, micros: I.Nat64 }),
          pending: I.Null,
          declined: I.Null,
          uncertain: I.Null,
          offline: I.Null,
        }),
      ],
      [],
    ),
  });
const deployments = Object.keys(config);
const agent = await HttpAgent.create({
  host: "https://icp-api.io",
  retryTimes: 0,
});
const gateways = Object.fromEntries(
  deployments.map((k) => [
    k,
    Actor.createActor(service, { agent, canisterId: config[k].gateway }),
  ]),
);
let selected = config.ordinary ? "ordinary" : "engine",
  requests = 0,
  refused = 0,
  confirmed = 0,
  totalMs = 0,
  pending;
function stage(index, message, action) {
  for (const step of document.querySelectorAll("[data-stage]"))
    step.classList.toggle("active", Number(step.dataset.stage) <= index);
  el("journey").textContent = message;
  el("step").hidden = !action;
  el("step").textContent = action ?? "";
  if (!action) pending = undefined;
}
function resetPayment() {
  stage(0, "Try both cursors to compare confirmation times.");
  el("result").textContent = "Simulation only · No tokens move.";
  delete el("result").dataset.error;
}
function busy(value) {
  document.querySelectorAll("button").forEach((b) => (b.disabled = value));
}
async function select(key) {
  el("gateway").textContent = "Payments · " + config[key].gateway;
  resetPayment();
  selected = key;
  for (const name of Object.keys(gateways))
    el(name).setAttribute("aria-pressed", String(name === key));
  el("location").textContent = "Checking services…";
  el("result").textContent = "Simulation only · No tokens move.";
  let value, inventory;
  try {
    const [id] = await gateways[key].serving();
    inventory = id?.ledger.toText();
    value = id?.tx_index.toText() ?? "No destination configured";
  } catch {
    value = "Destination unconfirmed";
  }
  if (selected === key) {
    el("location").textContent = "Transaction index · " + value;
    el("inventory").textContent =
      "Ledger · " + (inventory ?? "Destination unconfirmed");
  }
}
for (const key of ["ordinary", "engine"]) {
  if (gateways[key]) el(key).onclick = () => select(key);
  else el(key).hidden = true;
}
void select(selected);
let scenario = "stale";
function choose(id) {
  scenario = id;
  resetPayment();
  const amount = scenario === "decline" ? 125 : 75;
  el("amount").textContent = String(amount);
  el("submit").firstChild.textContent = "Send " + amount + " ckUSDC ";
  for (const option of ["stale", "fixed", "decline"])
    el(option).setAttribute("aria-pressed", String(option === id));
}
for (const id of ["stale", "fixed", "decline"])
  el(id).onclick = () => choose(id);
el("step").onclick = async () => {
  if (!pending) return;
  const { opened, block } = pending;
  if (!opened) {
    pending.opened = true;
    stage(
      1,
      "Receipt · Block #" + block + " · 75 ckUSDC to Studio account",
      "Acknowledge receipt",
    );
  } else {
    el("confirmed").textContent = String(++confirmed);
    stage(2, "Receipt acknowledged · Block #" + block);
  }
};
el("submit").onclick = async () => {
  resetPayment();
  const key = selected,
    amount = scenario === "decline" ? 125 : 75,
    start = performance.now();
  busy(true);
  el("result").textContent = "Payment pending…";
  stage(0, "Waiting for ledger and receipt confirmation…");
  let label,
    ok = false,
    declined = false,
    receipt;
  try {
    const reply = await gateways[key].pay(
      amount * 1_000_000,
      scenario === "stale",
    );
    receipt = reply.confirmed ?? reply.delayed;
    ok = !!receipt;
    declined = "declined" in reply;
    label = ok
      ? Number(receipt.micros) / 1_000_000 +
        " ckUSDC · " +
        ("delayed" in reply ? "Receipt delayed" : "Receipt ready")
      : declined
        ? "Payment declined · Insufficient balance"
        : "pending" in reply
          ? "Settled · Receipt pending"
          : "offline" in reply
            ? "Payments unavailable"
            : "Transfer unconfirmed";
  } catch {
    label = "Transfer unconfirmed";
  }
  const elapsed = Math.round(performance.now() - start);
  el("result").textContent = label;
  el("result").dataset.error = String(!ok);
  totalMs += elapsed;
  el("total").textContent = String(requests + 1);
  el("mean").textContent = Math.round(totalMs / (requests + 1)) + " ms";
  if (ok) {
    pending = { block: receipt.block };
    stage(
      0,
      "Settled · " +
        elapsed +
        " ms to receipt · " +
        (scenario === "stale" ? "4,096 blocks rescanned" : "1 block checked"),
      "Open receipt",
    );
  } else if (declined) {
    el("refused").textContent = String(++refused);
    stage(0, "Ledger declined payment. The index was not called.");
  } else stage(0, "No receipt yet. Check the ledger before sending again.");
  const rows = el("rows"),
    row = document.createElement("li");
  if (requests++ === 0) rows.replaceChildren();
  for (const text of [
    key === "engine" ? "Cloud Engine" : "Application subnet",
    amount + " ckUSDC",
    label,
    elapsed + " ms",
  ]) {
    const cell = document.createElement("span");
    cell.textContent = text;
    row.append(cell);
  }
  row.dataset.error = String(!ok);
  rows.prepend(row);
  if (rows.children.length > 5) rows.lastChild.remove();
  busy(false);
};
