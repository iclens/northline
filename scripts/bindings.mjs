// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";

const dir = "site/generated";
mkdirSync(dir, { recursive: true });
const header =
  readFileSync(import.meta.filename, "utf8").split("\n\n")[0] + "\n\n";
const clean = (src) => src.trim().replace(/[ \t]+$/gm, "") + "\n";
for (const name of ["payments", "ledger", "tx_index"]) {
  const file = name + "/" + name + ".did";
  if (name === "payments")
    writeFileSync(file, clean(readFileSync(".build/payments.did", "utf8")));
  for (const target of ["js", "ts"]) {
    const result = execFileSync(
      process.env.DIDC ?? "didc",
      ["bind", file, "-t", target],
      { encoding: "utf8" },
    );
    writeFileSync(
      dir + "/" + name + (target === "js" ? ".js" : ".d.ts"),
      header + clean(result),
    );
  }
}
