// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: AGPL-3.0-only

import { test, expect } from "@playwright/test";
import {
  cpSync,
  mkdtempSync,
  symlinkSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, basename } from "node:path";
import { execFileSync } from "node:child_process";

let project: string, url: string;
function run(...args: string[]) {
  return execFileSync(process.execPath, args, {
    cwd: project,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
}
function icp(...args: string[]) {
  return execFileSync("icp", args, {
    cwd: project,
    encoding: "utf8",
    env: { ...process.env, ICP_PROJECT_ROOT: project },
  });
}

test.beforeAll(() => {
  test.setTimeout(300000);
  project = mkdtempSync(join(tmpdir(), "northline-browser-"));
  for (const path of [
    "icp.yaml",
    "rust-toolchain.toml",
    "package.json",
    "build.mjs",
    "vite.config.ts",
    "scripts",
    "ledger",
    "tx_index",
    "payments",
    "site",
  ]) {
    cpSync(path, join(project, path), {
      recursive: true,
      filter: (f) =>
        ![
          "target",
          "dist",
          "dist-local",
          ".mops",
          ".icp",
          "node_modules",
        ].includes(basename(f)),
    });
  }
  symlinkSync(resolve("node_modules"), join(project, "node_modules"), "dir");
  run("scripts/local.mjs");
  const net = JSON.parse(icp("network", "status", "local", "--json"));
  const ids = JSON.parse(
    readFileSync(join(project, ".icp/cache/mappings/local.ids.json"), "utf8"),
  );
  url = "http://" + ids.wallet + ".localhost:" + new URL(net.gateway_url).port;
});
test.afterAll(() => {
  if (!project) return;
  icp("network", "stop", "local");
  rmSync(project, { recursive: true, force: true });
});

const external: string[] = [];
test.afterEach(() => expect(external.splice(0)).toEqual([]));
test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) => {
    const target = new URL(route.request().url());
    if (
      target.origin === url ||
      target.origin === url.replace(/[^/]+\.localhost/, "127.0.0.1")
    )
      return route.continue();
    external.push(target.origin);
    return route.abort();
  });
  await page.goto(url);
  await expect(page.getByText("Available balance")).toBeVisible();
});

test("send, acknowledge, reload and find a receipt", async ({ page }) => {
  const balance = page.locator(".balance");
  await expect(balance).toContainText("640.00");
  await page.getByRole("link", { name: "Send payment" }).click();
  const amount = page.getByLabel("Amount");
  for (const bad of ["0", "-1", "1.0000001", "999"]) {
    await amount.fill(bad);
    await expect(page.getByText("Review payment")).toBeDisabled();
  }
  await amount.fill("1.37");
  await page.getByText("Review payment").click();
  await page.getByText("Confirm payment").click();
  await page.getByText("Acknowledge receipt").click();
  await expect(page.getByText(/Receipt acknowledged/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Receipt acknowledged/)).toBeVisible();
  const id = await page.locator("dd").first().innerText();
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(balance).toContainText("638.63");
  await page.getByRole("link", { name: "Transactions", exact: true }).click();
  await page.getByText("Next").click();
  await page.getByLabel("Search payments").fill(id);
  await expect(page.locator("a.row")).toHaveCount(1);
  await expect(page.locator("a.row")).toContainText("1.37");
});

test("phone layout, recipient, abandoned payment and preferences", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(375);
  const initial = await page.locator(".balance").innerText();
  await page.getByRole("link", { name: "Fieldwork", exact: true }).click();
  await expect(page.getByLabel("Recipient")).toHaveValue("1");
  await page.getByText("Review payment").click();
  await page.getByRole("link", { name: "Settings" }).click();
  for (const choice of ["granted", "denied"]) {
    await page.getByLabel("Optional analytics").selectOption(choice);
    await page.reload();
    await expect(page.getByLabel("Optional analytics")).toHaveValue(choice);
  }
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.locator(".balance")).toHaveText(initial);
});

test("sandbox outcomes, duplicate protection and browser errors", async ({
  page,
}) => {
  const sandbox = page.getByText("Developer sandbox");
  await sandbox.click();
  await page.getByText("Handled error", { exact: true }).click();
  await expect(page.getByText("Handled the sample error.")).toBeVisible();
  const exception = page.waitForEvent("pageerror");
  await page.getByText("Unhandled error").click();
  expect((await exception).message).toContain("Northline sandbox example");
  for (const [mode, pattern] of [
    ["decline", /No funds were debited/],
    ["stale", /replayed recent ledger/],
  ] as const) {
    await page.getByLabel("Index and ledger behavior").selectOption(mode);
    await page.getByText("Review payment").click();
    await page.getByText("Confirm payment").click();
    await expect(page.getByText(pattern)).toBeVisible();
    await sandbox.click();
  }
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  const before = await page.locator(".balance").innerText();
  await sandbox.click();
  await page.getByText("Repeat last request ID").click();
  await expect(page.getByText(/Reused /)).toBeVisible();
  await page.getByRole("link", { name: "Overview", exact: true }).click();
  await expect(page.locator(".balance")).toHaveText(before);
});

for (const mode of ["index-down", "lost-reply"]) {
  test("reconcile without a duplicate debit · " + mode, async ({ page }) => {
    const before = Number.parseFloat(
      await page.locator(".balance").innerText(),
    );
    try {
      run("scripts/scenario.mjs", mode);
      await page.getByRole("link", { name: "Send payment" }).click();
      await page.getByLabel("Amount").fill("3");
      await page.getByText("Review payment").click();
      await page.getByText("Confirm payment").click();
      await expect(page.locator(".badge")).toHaveText(
        mode === "index-down" ? "pending" : "uncertain",
      );
    } finally {
      run("scripts/scenario.mjs", "restore");
    }
    await page.getByText("Check status").click();
    await expect(page.getByText("Payment receipt")).toBeVisible();
    await page.getByRole("link", { name: "Overview", exact: true }).click();
    await expect(page.locator(".balance")).toContainText(
      (before - 3).toFixed(2),
    );
  });
}
