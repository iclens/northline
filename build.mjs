// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: Apache-2.0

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
