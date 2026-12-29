// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import type { Principal } from '@icp-sdk/core/principal';
import type { ActorMethod } from '@icp-sdk/core/agent';
import type { IDL } from '@icp-sdk/core/candid';

export interface Request {
  'id' : string,
  'micros' : number,
  'recipient' : number,
}
export type Transfer = { 'settled' : { 'block' : number } } |
  { 'invalid' : null } |
  { 'declined' : null };
export interface _SERVICE {
  'balance' : ActorMethod<[], bigint>,
  'configure' : ActorMethod<[Principal], boolean>,
  'decision' : ActorMethod<[string], [] | [Transfer]>,
  'page' : ActorMethod<[number, number], Array<string>>,
  'transfer' : ActorMethod<[Request], Transfer>,
}
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
