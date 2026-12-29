// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { icp, localNetwork } from "./network.mjs";
localNetwork();
function service(action, name) {
  console.log(icp("canister", action, name, "-e", "local"));
}
function lostReply(armed) {
  const result = icp(
    "canister",
    "call",
    "ledger",
    "lose_reply",
    "(" + armed + ")",
    "-e",
    "local",
    "--json",
  );
  if (JSON.parse(result).response_candid !== "(true)")
    throw Error("Controller access required");
}
switch (process.argv[2]) {
  case "index-down":
    service("stop", "tx_index");
    break;
  case "ledger-down":
    service("stop", "ledger");
    break;
  case "lost-reply":
    lostReply(true);
    break;
  case "trap":
    try {
      icp(
        "canister",
        "call",
        "ledger",
        "exercise_recovery",
        "()",
        "-e",
        "local",
      );
    } catch (error) {
      if (!String(error.stderr).includes("NORTHLINE_LEDGER_DRILL")) throw error;
      break;
    }
    throw Error("The controller-only test trap did not fire");
  case "restore":
    service("start", "ledger");
    service("start", "tx_index");
    lostReply(false);
    break;
  default:
    throw Error("Choose index-down, ledger-down, lost-reply, trap or restore");
}
console.log("Local scenario:", process.argv[2]);
