// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

use candid::{CandidType, Deserialize, Principal};
use std::cell::RefCell;

const OPENING: u64 = 1_000_000_000;
const LIMIT: usize = 500;

#[derive(CandidType, Deserialize, Clone, PartialEq)]
struct Request {
    id: String,
    micros: u32,
    recipient: u8,
}

#[derive(CandidType, Deserialize, Clone)]
enum Transfer {
    #[serde(rename = "settled")]
    Settled { block: u32 },
    #[serde(rename = "declined")]
    Declined,
    #[serde(rename = "invalid")]
    Invalid,
}

#[derive(Default, CandidType, Deserialize)]
struct State {
    payments: Option<Principal>,
    decisions: Vec<(Request, Transfer)>,
    blocks: Vec<String>,
    spent: u64,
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
fn configure(payments: Principal) -> bool {
    if !ic_cdk::api::is_controller(&ic_cdk::api::msg_caller()) {
        return false;
    }
    DATA.with_borrow_mut(|data| *data.payments.get_or_insert(payments) == payments)
}

#[ic_cdk::query]
fn balance() -> u64 {
    DATA.with_borrow(|data| OPENING - data.spent)
}

#[ic_cdk::update]
async fn transfer(request: Request) -> Transfer {
    let result = DATA.with_borrow_mut(|data| {
        if data.payments != Some(ic_cdk::api::msg_caller()) {
            return Transfer::Invalid;
        }
        if let Some((original, outcome)) = data.decisions.iter().find(|(r, _)| r.id == request.id) {
            return if original == &request {
                outcome.clone()
            } else {
                Transfer::Invalid
            };
        }
        if data.decisions.len() >= LIMIT || request.micros == 0 || request.recipient >= 3 {
            return Transfer::Invalid;
        }
        let amount = u64::from(request.micros);
        let outcome = if amount > OPENING - data.spent {
            Transfer::Declined
        } else {
            data.spent += amount;
            data.blocks.push(request.id.clone());
            Transfer::Settled {
                block: data.blocks.len() as u32,
            }
        };
        data.decisions.push((request, outcome.clone()));
        outcome
    });
    #[cfg(feature = "sandbox")]
    if matches!(result, Transfer::Settled { .. }) && LOSE_REPLY.replace(false) {
        // Cross a real commit boundary before deliberately losing the reply.
        let _ = ic_cdk::call::Call::bounded_wait(ic_cdk::api::canister_self(), "page")
            .with_args(&(0u32, 1u32))
            .await;
        ic_cdk::trap("NORTHLINE_LOST_REPLY")
    }
    result
}

// Recovery only reads the original decision. It never submits a new transfer.
#[ic_cdk::update]
fn decision(id: String) -> Option<Transfer> {
    DATA.with_borrow(|data| {
        data.decisions
            .iter()
            .find(|(r, _)| r.id == id)
            .map(|(_, result)| result.clone())
    })
}

#[ic_cdk::update]
fn page(start: u32, limit: u32) -> Vec<String> {
    DATA.with_borrow(|data| {
        data.blocks
            .iter()
            .skip(start as usize)
            .take(limit.min(16) as usize)
            .cloned()
            .collect()
    })
}

#[cfg(feature = "sandbox")]
thread_local! { static LOSE_REPLY: std::cell::Cell<bool> = const {std::cell::Cell::new(false)}; }

#[cfg(feature = "sandbox")]
#[ic_cdk::update]
fn lose_reply(armed: bool) -> bool {
    if !ic_cdk::api::is_controller(&ic_cdk::api::msg_caller()) {
        return false;
    }
    LOSE_REPLY.set(armed);
    true
}

#[cfg(feature = "sandbox")]
#[ic_cdk::update]
fn exercise_recovery() -> bool {
    if !ic_cdk::api::is_controller(&ic_cdk::api::msg_caller()) {
        return false;
    }
    ic_cdk::trap("NORTHLINE_LEDGER_DRILL")
}

ic_cdk::export_candid!();

#[cfg(not(feature = "sandbox"))]
#[test]
fn candid_contract() {
    assert_eq!(
        __export_service().trim(),
        include_str!("../ledger.did").trim()
    );
}
