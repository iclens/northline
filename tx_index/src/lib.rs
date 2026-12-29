// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

use candid::{CandidType, Deserialize, Principal};
use ic_cdk::call::Call;
use std::{cell::RefCell, collections::BTreeMap};

#[derive(CandidType, Deserialize)]
enum Lookup {
    #[serde(rename = "current")]
    Current,
    #[serde(rename = "rescanned")]
    Rescanned,
    #[serde(rename = "pending")]
    Pending,
}

#[derive(Default, CandidType, Deserialize)]
struct State {
    route: Option<(Principal, Principal)>,
    receipts: BTreeMap<u32, String>,
}

thread_local! {
    static DATA: RefCell<State> = RefCell::new(State::default());
}

#[ic_cdk::pre_upgrade]
fn save() {
    DATA.with_borrow(|data| ic_cdk::storage::stable_save((data,)).expect("save state"));
}

#[ic_cdk::post_upgrade]
fn restore() {
    if ic_cdk::api::stable_size() > 0 {
        let (data,): (State,) = ic_cdk::storage::stable_restore().expect("restore state");
        DATA.set(data);
    }
}

#[ic_cdk::update]
fn configure(payments: Principal, ledger: Principal) -> bool {
    if !ic_cdk::api::is_controller(&ic_cdk::api::msg_caller()) {
        return false;
    }
    let route = (payments, ledger);
    DATA.with_borrow_mut(|data| *data.route.get_or_insert(route) == route)
}

#[ic_cdk::query]
fn receipt(block: u32) -> Option<String> {
    DATA.with_borrow(|data| data.receipts.get(&block).cloned())
}

async fn scan(block: u32, stale: bool) -> Lookup {
    let Some((payments, ledger)) = DATA.with_borrow(|data| data.route) else {
        return Lookup::Pending;
    };
    if payments != ic_cdk::api::msg_caller() || !(1..=500).contains(&block) {
        return Lookup::Pending;
    }
    // A stale cursor replays at most 16 real entries in four pages.
    let mut cursor = if stale {
        block.saturating_sub(16)
    } else {
        block - 1
    };
    while cursor < block {
        let count = (block - cursor).min(4);
        let response = Call::bounded_wait(ledger, "page")
            .with_args(&(cursor, count))
            .await;
        let Some(ids) = response.ok().and_then(|r| r.candid::<Vec<String>>().ok()) else {
            return Lookup::Pending;
        };
        if ids.len() != count as usize {
            return Lookup::Pending;
        }
        DATA.with_borrow_mut(|data| {
            for id in ids {
                cursor += 1;
                data.receipts.insert(cursor, id);
            }
        });
    }
    if stale {
        Lookup::Rescanned
    } else {
        Lookup::Current
    }
}

#[ic_cdk::update]
async fn lookup(block: u32) -> Lookup {
    scan(block, false).await
}

#[ic_cdk::update]
async fn replay(block: u32) -> Lookup {
    scan(block, true).await
}

ic_cdk::export_candid!();

#[test]
fn candid_contract() {
    assert_eq!(
        __export_service().trim(),
        include_str!("../tx_index.did").trim()
    );
}
