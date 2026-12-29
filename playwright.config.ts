// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  testMatch: "wallet.spec.ts",
  timeout: 60000,
  expect: { timeout: 12000 },
  workers: 1,
  use: { browserName: "chromium", serviceWorkers: "block" },
});
