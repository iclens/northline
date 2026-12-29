// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: Apache-2.0

declare const __LOCAL__: boolean;
interface ImportMetaEnv {
  readonly NORTHLINE: {
    target: "local" | "engine" | "ordinary";
    host: string;
    gateway: string;
    rootKey?: number[];
  };
}
