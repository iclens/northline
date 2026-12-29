// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { PocketIc, PocketIcServer } from "@dfinity/pic";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { readFileSync } from "node:fs";
import { idlFactory as payments } from "../site/generated/payments.js";
import { idlFactory as ledger } from "../site/generated/ledger.js";
import { idlFactory as tx_index } from "../site/generated/tx_index.js";

const wasm = (name) => ".build/" + name + ".wasm";
for (const name of ["ledger", "tx_index", "payments"])
  execFileSync(process.execPath, ["scripts/build.mjs", name], {
    stdio: "inherit",
  });
const normalize = (path) =>
  readFileSync(path, "utf8").replace(/\s+/g, " ").trim();
assert.equal(
  normalize(".build/payments.did"),
  normalize("payments/payments.did"),
);

test("Northline on PocketIC", async (t) => {
  const server = await PocketIcServer.start(
    process.env.POCKET_IC_BIN ? { binPath: process.env.POCKET_IC_BIN } : {},
  );
  t.after(async () => server.stop());
  const pic = await PocketIc.create(server.getUrl());
  const install = (name, idlFactory) =>
    pic.setupCanister({ idlFactory, wasm: wasm(name) });
  const book = await install("ledger", ledger);
  const index = await install("tx_index", tx_index);
  const { actor: app, canisterId } = await install("payments", payments);
  const routes = { ledger: book.canisterId, tx_index: index.canisterId };
  const request = { id: "test-1", micros: 75000000, recipient: 0 };
  try {
    await t.test(
      "configure the route once and restrict direct writes",
      async () => {
        assert.deepEqual(await app.pay(request, false), { offline: null });
        assert(await book.actor.configure(canisterId));
        assert(await index.actor.configure(canisterId, book.canisterId));
        assert(await app.route([], routes));
        assert.equal(await app.route([], routes), false);
        assert.deepEqual(await book.actor.transfer(request), { invalid: null });
      },
    );
    await t.test(
      "deduplicate payments, validate amounts and acknowledge once",
      async () => {
        const expected = { confirmed: { block: 1, micros: 75000000n } };
        assert.deepEqual(await app.pay(request, false), expected);
        assert.deepEqual(await app.pay(request, true), expected);
        assert.deepEqual(await app.pay({ ...request, micros: 1 }, false), {
          invalid: null,
        });
        assert.deepEqual(
          await app.pay({ ...request, id: "zero", micros: 0 }, false),
          { invalid: null },
        );
        assert.deepEqual(
          await app.pay(
            { ...request, id: "decline", micros: 1000000000 },
            false,
          ),
          { declined: null },
        );
        assert.equal(await app.acknowledge("decline"), false);
        assert(await app.acknowledge(request.id));
        assert.equal(await app.acknowledge(request.id), false);
        assert.equal(await book.actor.balance(), 925000000n);
        assert.deepEqual(await index.actor.receipt(1), [request.id]);
      },
    );
    await t.test("replay multiple pages of settled transactions", async () => {
      for (let block = 2; block <= 12; block++) {
        const id = "test-" + block;
        const result = await app.pay(
          { ...request, id, micros: 1250000 },
          block === 12,
        );
        assert.deepEqual(result, {
          [block === 12 ? "delayed" : "confirmed"]: { block, micros: 1250000n },
        });
        assert.deepEqual(await index.actor.receipt(block), [id]);
      }
    });
    await t.test(
      "retain balances, payments, acknowledgements and receipts across upgrades",
      async () => {
        const before = await app.history();
        const balance = await book.actor.balance();
        for (const [name, id] of [
          ["ledger", book.canisterId],
          ["tx_index", index.canisterId],
          ["payments", canisterId],
        ]) {
          await pic.upgradeCanister({
            canisterId: id,
            wasm: wasm(name),
            ...(name === "payments"
              ? {
                  upgradeModeOptions: {
                    skip_pre_upgrade: [],
                    wasm_memory_persistence: [{ keep: null }],
                  },
                }
              : {}),
          });
        }
        assert.deepEqual(await app.history(), before);
        assert.equal(await book.actor.balance(), balance);
        assert.deepEqual(await index.actor.receipt(12), ["test-12"]);
        assert.equal(
          (await app.serving())[0].ledger.toText(),
          book.canisterId.toText(),
        );
      },
    );
    await t.test(
      "recover a pending receipt without a second debit",
      async () => {
        const empty = await pic.createCanister();
        const missing = { ...routes, tx_index: empty };
        assert(await app.route([routes], missing));
        assert.deepEqual(await app.pay({ ...request, id: "pending" }, false), {
          pending: { block: 13 },
        });
        const balance = await book.actor.balance();
        assert(await app.route([missing], routes));
        assert.deepEqual(await app.recover("pending"), {
          confirmed: { block: 13, micros: 75000000n },
        });
        assert.equal(await book.actor.balance(), balance);
        const offline = { ...routes, ledger: empty };
        assert(await app.route([routes], offline));
        assert.deepEqual(await app.pay({ ...request, id: "unknown" }, false), {
          uncertain: null,
        });
        assert(await app.route([offline], routes));
        assert.deepEqual(await app.recover("unknown"), { uncertain: null });
        assert.equal(await book.actor.balance(), balance);
      },
    );
  } finally {
    await pic.tearDown();
  }
});
