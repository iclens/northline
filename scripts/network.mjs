// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export function icp(...args) {
  const env = {
    ...process.env,
    ICP_PROJECT_ROOT: process.cwd(),
    ICP_TELEMETRY_DISABLED: "1",
  };
  for (const key of ["ICP_NETWORK", "ICP_ENVIRONMENT", "ICP_ROOT_KEY"])
    delete env[key];
  return execFileSync("icp", args, {
    encoding: "utf8",
    env,
    stdio: ["ignore", "pipe", "pipe"],
  });
}
export function localNetwork() {
  const net = JSON.parse(icp("network", "status", "local", "--json"));
  const url = new URL(net.gateway_url);
  if (
    !net.managed ||
    url.protocol !== "http:" ||
    !["localhost", "127.0.0.1"].includes(url.hostname) ||
    !url.port ||
    !net.root_key
  ) {
    throw Error("Expected Northline's local managed network");
  }
  return {
    host: "http://127.0.0.1:" + url.port,
    rootKey: [...Buffer.from(net.root_key, "hex")],
  };
}
export function mappings() {
  return JSON.parse(readFileSync(".icp/cache/mappings/local.ids.json", "utf8"));
}
