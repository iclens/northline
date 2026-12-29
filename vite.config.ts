// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { defineConfig } from "vite";
import { localNetwork, mappings } from "./scripts/network.mjs";
import { Principal } from "@icp-sdk/core/principal";

export default defineConfig(({ command }) => {
  const target =
    command === "serve" ? "local" : (process.env.NORTHLINE_TARGET ?? "local");
  if (!["local", "ordinary", "engine"].includes(target))
    throw Error("Unknown build target");
  const gateway =
    target === "local" ? mappings().payments : process.env.NORTHLINE_PAYMENTS;
  if (!gateway || Principal.fromText(gateway).toUint8Array().at(-1) !== 1)
    throw Error("Expected a Payments canister ID");
  const config =
    target === "local"
      ? { ...localNetwork(), gateway }
      : { gateway, host: "https://icp-api.io" };
  return {
    root: "site",
    build: {
      outDir: target === "local" ? "dist-local" : "dist",
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [{ name: "icp", test: /node_modules\/@icp-sdk\// }],
          },
        },
        onwarn(warning, warn) {
          // This is a client-only application. Router modules mark their React server boundary.
          if (
            warning.code === "MODULE_LEVEL_DIRECTIVE" &&
            warning.message.includes("use client") &&
            warning.id?.includes("@tanstack/")
          )
            return;
          warn(warning);
        },
      },
    },
    server: { host: "127.0.0.1", port: 5173, strictPort: true },
    define: {
      "import.meta.env.NORTHLINE": JSON.stringify({ ...config, target }),
      __LOCAL__: JSON.stringify(target === "local"),
    },
  };
});
