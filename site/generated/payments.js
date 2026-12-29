// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

export const idlFactory = ({ IDL }) => {
  const Receipt = IDL.Record({ 'micros' : IDL.Nat64, 'block' : IDL.Nat32 });
  const Settlement = IDL.Record({ 'block' : IDL.Nat32 });
  const Payment = IDL.Variant({
    'delayed' : Receipt,
    'pending' : Settlement,
    'invalid' : IDL.Null,
    'full' : IDL.Null,
    'uncertain' : IDL.Null,
    'confirmed' : Receipt,
    'declined' : IDL.Null,
    'offline' : IDL.Null,
    'processing' : IDL.Null,
  });
  const Request = IDL.Record({
    'id' : IDL.Text,
    'micros' : IDL.Nat32,
    'recipient' : IDL.Nat8,
  });
  const Order = IDL.Record({
    'at' : IDL.Int,
    'result' : Payment,
    'request' : Request,
    'acknowledged' : IDL.Bool,
  });
  const Destinations = IDL.Record({
    'tx_index' : IDL.Principal,
    'ledger' : IDL.Principal,
  });
  return IDL.Service({
    'acknowledge' : IDL.Func([IDL.Text], [IDL.Bool], []),
    'history' : IDL.Func([], [IDL.Vec(Order)], ['query']),
    'pay' : IDL.Func([Request, IDL.Bool], [Payment], []),
    'recover' : IDL.Func([IDL.Text], [Payment], []),
    'route' : IDL.Func([IDL.Opt(Destinations), Destinations], [IDL.Bool], []),
    'serving' : IDL.Func([], [IDL.Opt(Destinations)], ['query']),
  });
};
export const init = ({ IDL }) => { return []; };
