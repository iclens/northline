// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import Principal "mo:core/Principal";
import Nat32 "mo:core/Nat32";
import Nat64 "mo:core/Nat64";

persistent actor Payments {
  type TxIndex = actor {
    lookup : shared (Nat32) -> async { #current; #rescanned; #pending };
    replay : shared (Nat32) -> async { #current; #rescanned; #pending };
  };
  type Ledger = actor { transfer : shared (Nat32) -> async { #settled : { block : Nat32 }; #declined } };
  type Destinations = { tx_index : Principal; ledger : Principal };
  type Receipt = { block : Nat32; micros : Nat64 };
  type Payment = { #confirmed : Receipt; #delayed : Receipt; #declined; #pending; #offline; #uncertain };
  var destination : ?Destinations = null;

  public shared ({ caller }) func route(expected : ?Destinations, next : Destinations) : async Bool {
    if (not Principal.isController(caller) or destination != expected or next.tx_index == next.ledger) return false;
    destination := ?next;
    true
  };

  public query func serving() : async ?Destinations { destination };

  public shared func pay(micros : Nat32, stale : Bool) : async Payment {
    let id = switch (destination) { case null return #offline; case (?p) p };
    let tx_index : TxIndex = actor (Principal.toText(id.tx_index));
    let ledger : Ledger = actor (Principal.toText(id.ledger));
    try {
      let transfer = await ledger.transfer(micros);
      let block = switch (transfer) { case (#declined) return #declined; case (#settled t) t.block };
      let receipt : Receipt = { block; micros = Nat64.fromNat(Nat32.toNat(micros)) };
      try {
        let result = if (stale) { await tx_index.replay(block) } else { await tx_index.lookup(block) };
        switch (result) {
          case (#rescanned) #delayed(receipt);
          case (#current) #confirmed(receipt);
          case (#pending) #pending;
        }
      } catch (_) { #pending }
    } catch (_) {
      // A timeout can follow settlement. Never retry a transfer automatically.
      #uncertain
    }
  };
}
