// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { build } from "vite";
const [, , target, payments] = process.argv;
if (target) {
  if (!["engine", "ordinary"].includes(target) || !payments)
    throw Error("Use npm run build -- engine|ordinary PAYMENTS_CANISTER_ID");
  process.env.NORTHLINE_TARGET = target;
  process.env.NORTHLINE_PAYMENTS = payments;
}
await build(
  process.env.NORTHLINE_CHECK === target && target
    ? { build: { outDir: "../.build/" + target, emptyOutDir: true } }
    : {},
);
