// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { PocketIc, PocketIcServer } from "@dfinity/pic";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { buildSite } from "./site-build.mjs";
export const service = ({ IDL: I }) => {
  const destinations = I.Record({ tx_index: I.Principal, ledger: I.Principal });
  return I.Service({
    route: I.Func([I.Opt(destinations), destinations], [I.Bool], []),
    pay: I.Func(
      [I.Nat32, I.Bool],
      [
        I.Variant({
          confirmed: I.Record({ block: I.Nat32, micros: I.Nat64 }),
          delayed: I.Record({ block: I.Nat32, micros: I.Nat64 }),
          declined: I.Null,
          pending: I.Null,
          uncertain: I.Null,
          offline: I.Null,
        }),
      ],
      [],
    ),
  });
};
assert(process.env.MOPS_CORE, "Set MOPS_CORE to the Motoko core src directory");
mkdirSync(".build", { recursive: true });
execFileSync("moc", [
  "--package",
  "core",
  process.env.MOPS_CORE,
  "-o",
  ".build/payments.wasm",
  "payments/src/main.mo",
]);
for (const name of ["ledger", "tx_index"])
  execFileSync(
    "cargo",
    [
      "build",
      "--locked",
      "--manifest-path",
      name + "/Cargo.toml",
      "--target",
      "wasm32-unknown-unknown",
      "--release",
      "--target-dir",
      ".build/target",
    ],
    { stdio: "inherit" },
  );
const server = await PocketIcServer.start(
  process.env.POCKET_IC_BIN ? { binPath: process.env.POCKET_IC_BIN } : {},
);
let pic;
try {
  pic = await PocketIc.create(server.getUrl());
  async function install(name) {
    const canisterId = await pic.createCanister();
    await pic.installCode({
      canisterId,
      wasm: ".build/target/wasm32-unknown-unknown/release/" + name + ".wasm",
    });
    return canisterId;
  }
  const ledger = await install("ledger"),
    tx_index = await install("tx_index");
  const { actor, canisterId } = await pic.setupCanister({
    idlFactory: service,
    wasm: ".build/payments.wasm",
  });
  assert(await actor.route([], { ledger, tx_index }));
  for (const [amount, stale, outcome] of [
    [75000000, false, "confirmed"],
    [75000000, true, "delayed"],
    [125000000, false, "declined"],
  ]) {
    assert.deepEqual(Object.keys(await actor.pay(amount, stale)), [outcome]);
    console.log(outcome);
  }
  await buildSite("ordinary", canisterId.toText(), ".build/wallet");
  console.log("Wallet compiled");
} finally {
  try {
    await pic?.tearDown();
  } finally {
    await server.stop();
  }
}
