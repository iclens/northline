// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const id = "rrkah-fqaaa-aaaaa-aaaaq-cai";
for (const target of ["ordinary", "engine"]) {
  const dir = ".build/" + target;
  execFileSync(process.execPath, ["build.mjs", target, id], {
    stdio: "inherit",
    env: { ...process.env, NORTHLINE_CHECK: target },
  });
  const js = readdirSync(dir + "/assets")
    .filter((s) => s.endsWith(".js"))
    .map((s) => readFileSync(dir + "/assets/" + s, "utf8"))
    .join("");
  assert(js.includes(id));
  assert(
    !js.includes("Developer sandbox") &&
      !js.includes("Northline sandbox example"),
  );
}
assert(!readFileSync(".build/ledger.wasm").includes("NORTHLINE_LOST_REPLY"));
