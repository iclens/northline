// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: Apache-2.0

export const idlFactory = ({ IDL }) => {
  const Lookup = IDL.Variant({
    'pending' : IDL.Null,
    'current' : IDL.Null,
    'rescanned' : IDL.Null,
  });
  return IDL.Service({
    'configure' : IDL.Func([IDL.Principal, IDL.Principal], [IDL.Bool], []),
    'lookup' : IDL.Func([IDL.Nat32], [Lookup], []),
    'receipt' : IDL.Func([IDL.Nat32], [IDL.Opt(IDL.Text)], ['query']),
    'replay' : IDL.Func([IDL.Nat32], [Lookup], []),
  });
};
export const init = ({ IDL }) => { return []; };
