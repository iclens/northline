// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { existsSync, mkdirSync, mkdtempSync, renameSync } from "node:fs";
import { icp, localNetwork } from "./network.mjs";

// Archive only this project's managed network and mappings. Keep the old state recoverable.
const state = ".icp/cache/networks/local";
if (existsSync(state)) {
  if (existsSync(state + "/descriptor.json")) {
    localNetwork();
    icp("network", "stop", "local");
  }
  mkdirSync(".build", { recursive: true });
  const backup = mkdtempSync(".build/local-backup-");
  renameSync(state, backup + "/local");
  const ids = ".icp/cache/mappings/local.ids.json";
  if (existsSync(ids)) renameSync(ids, backup + "/local.ids.json");
  console.log("Archived the previous local network in " + backup);
}
