// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { execFileSync as run } from "node:child_process";
import { copyFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const name = process.argv[2];
mkdirSync(".build", { recursive: true });
const out = resolve(
  process.env.ICP_WASM_OUTPUT_PATH || ".build/" + name + ".wasm",
);
if (name === "payments") {
  const cwd = "payments";
  const core = ".mops/core@2.6.2/src";
  if (!existsSync(cwd + "/" + core))
    run("mops", ["install", "--locked"], { cwd, stdio: "inherit" });
  const moc = run("mops", ["toolchain", "bin", "moc"], {
    cwd,
    encoding: "utf8",
  }).trim();
  run(moc, ["--package", "core", core, "--idl", "-o", out, "src/main.mo"], {
    cwd,
    stdio: "inherit",
  });
} else if (["ledger", "tx_index"].includes(name)) {
  const target = "wasm32-unknown-unknown";
  const cargo = run("rustup", ["which", "cargo"], { encoding: "utf8" }).trim();
  const env = {
    ...process.env,
    RUSTC: run("rustup", ["which", "rustc"], { encoding: "utf8" }).trim(),
  };
  const flags =
    name === "ledger" && process.argv[3] === "--sandbox"
      ? ["--features", "sandbox"]
      : [];
  run(
    cargo,
    [
      "build",
      ...flags,
      "--locked",
      "--manifest-path",
      name + "/Cargo.toml",
      "--target",
      target,
      "--release",
      "--target-dir",
      ".build/target",
    ],
    { env, stdio: "inherit" },
  );
  copyFileSync(".build/target/" + target + "/release/" + name + ".wasm", out);
} else throw Error("Unknown canister");
