// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import Array "mo:core/Array";
import Principal "mo:core/Principal";
import Nat32 "mo:core/Nat32";
import Time "mo:core/Time";

actor Payments {
  type Request = { id : Text; recipient : Nat8; micros : Nat32 };
  type Settlement = { block : Nat32 };
  type Decision = { #settled : Settlement; #declined; #invalid };
  type Receipt = { block : Nat32; micros : Nat64 };
  type Payment = {
    #confirmed : Receipt; #delayed : Receipt; #declined; #pending : Settlement;
    #offline; #uncertain; #invalid; #processing; #full
  };
  type Order = { request : Request; at : Int; result : Payment; acknowledged : Bool };
  type Destinations = { tx_index : Principal; ledger : Principal };
  type Ledger = actor {
    transfer : shared Request -> async Decision;
    decision : shared Text -> async ?Decision;
  };
  type Lookup = { #current; #rescanned; #pending };
  type TxIndex = actor {
    lookup : shared Nat32 -> async Lookup;
    replay : shared Nat32 -> async Lookup;
  };
  var destination : ?Destinations = null;
  var orders : [Order] = [];

  public shared ({ caller }) func route(expected : ?Destinations, next : Destinations) : async Bool {
    if (not caller.isController() or destination != expected or next.tx_index == next.ledger) return false;
    destination := ?next;
    true
  };

  public query func serving() : async ?Destinations { destination };
  public query func history() : async [Order] { orders };

  func find(id : Text) : ?Order {
    orders.find(func o = o.request.id == id)
  };

  func save(order : Order) {
    orders := orders.map(func o = if (o.request.id == order.request.id) order else o)
  };

  func finish(order : Order, decision : Decision, route : Destinations, stale : Bool) : async Payment {
    switch decision {
      case (#declined) #declined;
      case (#invalid) #invalid;
      case (#settled settlement) {
        let index : TxIndex = actor (route.tx_index.toText());
        let receipt = { block = settlement.block; micros = order.request.micros.toNat64() };
        try {
          let result = if (stale) await index.replay(settlement.block) else await index.lookup(settlement.block);
          switch result {
            case (#current) #confirmed(receipt);
            case (#rescanned) #delayed(receipt);
            case (#pending) #pending(settlement);
          }
        } catch (_) { #pending(settlement) }
      }
    }
  };

  public shared func pay(request : Request, stale : Bool) : async Payment {
    let ?targets = destination else return #offline;
    if (request.id.size() == 0 or request.id.size() > 64 or request.recipient >= 3 or request.micros == 0) return #invalid;
    switch (find(request.id)) {
      case (?old) return if (old.request == request) old.result else #invalid;
      case null {};
    };
    if (orders.size() >= 500) return #full;
    // Reserve the ID before yielding so concurrent submissions cannot debit twice.
    let order : Order = { request; at = Time.now(); result = #processing; acknowledged = false };
    let ledger : Ledger = actor (targets.ledger.toText());
    orders := [order].concat(orders);
    let result = try {
      let decision = await ledger.transfer(request);
      await finish(order, decision, targets, stale)
    } catch (_) { #uncertain };
    save({ order with result });
    result
  };

  public shared func recover(id : Text) : async Payment {
    let ?targets = destination else return #offline;
    let ?order = find(id) else return #invalid;
    switch (order.result) {
      case (#uncertain or #pending(_)) {};
      case other return other;
    };
    save({ order with result = #processing });
    let ledger : Ledger = actor (targets.ledger.toText());
    let result = try {
      switch (await ledger.decision(id)) {
        case null order.result;
        case (?decision) await finish(order, decision, targets, false);
      }
    } catch (_) { order.result };
    save({ order with result });
    result
  };

  public shared func acknowledge(id : Text) : async Bool {
    let ?order = find(id) else return false;
    switch (order.result) {
      case (#confirmed(_) or #delayed(_)) {
        if (order.acknowledged) return false;
        save({ order with acknowledged = true });
        true
      };
      case _ false;
    }
  };
}
