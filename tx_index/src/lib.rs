// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

use candid::CandidType;
use ic_cdk::call::Call;

#[derive(CandidType, serde::Serialize)]
enum Lookup {
    #[serde(rename = "current")]
    Current,
    #[serde(rename = "rescanned")]
    Rescanned,
    #[serde(rename = "pending")]
    Pending,
}

const TIP: u32 = 4096;
const PAGE: u32 = 1024;

// A small, ordered local history. Only the last entry matches the receipt.
// Bound the replay and yield between pages so the delay is real IC work.
#[ic_cdk::update]
async fn read_page(cursor: u32) -> bool {
    if ic_cdk::api::msg_caller() != ic_cdk::api::canister_self() || cursor >= TIP {
        return false;
    }
    // The sandbox publishes one batch per consensus step. Wait for fresh
    // subnet randomness as a round boundary, without adjusting span clocks.
    if ::ic_cdk::call::Call::bounded_wait(::candid::Principal::management_canister(), "raw_rand")
        .await
        .is_err()
    {
        ic_cdk::trap("Index batch unavailable");
    }
    let blocks: Vec<u32> = (cursor + 1..=(cursor + PAGE).min(TIP)).collect();
    blocks.contains(&TIP)
}

#[ic_cdk::update]
async fn lookup(block: u32) -> Lookup {
    if block != TIP {
        return Lookup::Pending;
    }
    let index = ic_cdk::api::canister_self();
    let reply = Call::bounded_wait(index, "read_page")
        .with_arg(TIP - 1)
        .await;
    match reply.ok().and_then(|r| r.candid::<bool>().ok()) {
        Some(true) => Lookup::Current,
        _ => Lookup::Pending,
    }
}

#[ic_cdk::update]
async fn replay(block: u32) -> Lookup {
    if block != TIP {
        return Lookup::Pending;
    }
    let index = ic_cdk::api::canister_self();
    for cursor in (0..TIP).step_by(PAGE as usize) {
        let reply = Call::bounded_wait(index, "read_page")
            .with_arg(cursor)
            .await;
        match reply.ok().and_then(|r| r.candid::<bool>().ok()) {
            Some(true) => return Lookup::Rescanned,
            Some(false) => (),
            None => return Lookup::Pending,
        }
    }
    Lookup::Pending
}
