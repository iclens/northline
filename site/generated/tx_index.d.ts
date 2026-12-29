// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import type { Principal } from '@icp-sdk/core/principal';
import type { ActorMethod } from '@icp-sdk/core/agent';
import type { IDL } from '@icp-sdk/core/candid';

export type Lookup = { 'pending' : null } |
  { 'current' : null } |
  { 'rescanned' : null };
export interface _SERVICE {
  'configure' : ActorMethod<[Principal, Principal], boolean>,
  'lookup' : ActorMethod<[number], Lookup>,
  'receipt' : ActorMethod<[number], [] | [string]>,
  'replay' : ActorMethod<[number], Lookup>,
}
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
