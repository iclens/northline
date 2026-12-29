// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

export const idlFactory = ({ IDL }) => {
  const Transfer = IDL.Variant({
    'settled' : IDL.Record({ 'block' : IDL.Nat32 }),
    'invalid' : IDL.Null,
    'declined' : IDL.Null,
  });
  const Request = IDL.Record({
    'id' : IDL.Text,
    'micros' : IDL.Nat32,
    'recipient' : IDL.Nat8,
  });
  return IDL.Service({
    'balance' : IDL.Func([], [IDL.Nat64], ['query']),
    'configure' : IDL.Func([IDL.Principal], [IDL.Bool], []),
    'decision' : IDL.Func([IDL.Text], [IDL.Opt(Transfer)], []),
    'page' : IDL.Func([IDL.Nat32, IDL.Nat32], [IDL.Vec(IDL.Text)], []),
    'transfer' : IDL.Func([Request], [Transfer], []),
  });
};
export const init = ({ IDL }) => { return []; };
