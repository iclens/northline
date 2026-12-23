// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

use candid::CandidType;

#[derive(CandidType, serde::Serialize)]
struct Settlement {
    block: u32,
}

#[derive(CandidType, serde::Serialize)]
enum Transfer {
    #[serde(rename = "settled")]
    Settled(Settlement),
    #[serde(rename = "declined")]
    Declined,
}

// A sandbox receipt for one deterministic fixture. No tokens or accounts.
#[ic_cdk::update]
fn transfer(micros: u32) -> Transfer {
    if micros == 75_000_000 {
        Transfer::Settled(Settlement { block: 4096 })
    } else {
        Transfer::Declined
    }
}

#[ic_cdk::update]
fn exercise_recovery() -> bool {
    if !ic_cdk::api::is_controller(&ic_cdk::api::msg_caller()) {
        return false;
    }
    ic_cdk::trap("NORTHLINE_LEDGER_DRILL")
}
