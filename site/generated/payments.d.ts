// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import type { Principal } from '@icp-sdk/core/principal';
import type { ActorMethod } from '@icp-sdk/core/agent';
import type { IDL } from '@icp-sdk/core/candid';

export interface Destinations { 'tx_index' : Principal, 'ledger' : Principal }
export interface Order {
  'at' : bigint,
  'result' : Payment,
  'request' : Request,
  'acknowledged' : boolean,
}
export type Payment = { 'delayed' : Receipt } |
  { 'pending' : Settlement } |
  { 'invalid' : null } |
  { 'full' : null } |
  { 'uncertain' : null } |
  { 'confirmed' : Receipt } |
  { 'declined' : null } |
  { 'offline' : null } |
  { 'processing' : null };
export interface Receipt { 'micros' : bigint, 'block' : number }
export interface Request {
  'id' : string,
  'micros' : number,
  'recipient' : number,
}
export interface Settlement { 'block' : number }
export interface _SERVICE {
  'acknowledge' : ActorMethod<[string], boolean>,
  'history' : ActorMethod<[], Array<Order>>,
  'pay' : ActorMethod<[Request, boolean], Payment>,
  'recover' : ActorMethod<[string], Payment>,
  'route' : ActorMethod<[[] | [Destinations], Destinations], boolean>,
  'serving' : ActorMethod<[], [] | [Destinations]>,
}
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
