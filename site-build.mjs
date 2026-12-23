// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { Principal } from "@icp-sdk/core/principal";
import { build } from "vite";
import { resolve } from "node:path";
export async function buildSite(target, gateway, output = "site/dist") {
  if (
    !["engine", "ordinary"].includes(target) ||
    !gateway ||
    Principal.fromText(gateway).toUint8Array().at(-1) !== 1
  )
    throw Error("Use npm run build -- engine|ordinary PAYMENTS_CANISTER_ID");
  await build({
    root: "site",
    configFile: false,
    define: {
      "import.meta.env.NORTHLINE": JSON.stringify({ [target]: { gateway } }),
    },
    build: { outDir: resolve(output), emptyOutDir: true },
  });
}
