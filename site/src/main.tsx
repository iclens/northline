// SPDX-FileCopyrightText: 2026 Emmanuel Chibuogwu
// SPDX-License-Identifier: Apache-2.0

import { createRoot } from "react-dom/client";
import {
  lazy,
  Suspense,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Link,
  Outlet,
  RouterProvider,
  createHashHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { Brand, Contacts } from "./ui";
import { Overview } from "./overview";
import { Details, Send, Transactions } from "./payments";
import { network, snapshot, type Wallet } from "./wallet";
import "../desk.css";

function Settings() {
  const [choice, setChoice] = useState(
    () => localStorage.getItem("northline.analytics") ?? "unknown",
  );
  const [motion, setMotion] = useState(
    () => localStorage.getItem("northline.motion") === "reduced",
  );
  return (
    <section className="panel narrow">
      <h1>Preferences</h1>
      <h2>Privacy</h2>
      <p>
        This demo saves your choice in this browser. It does not control analytics
        added separately to the site.
      </p>
      <label>
        Optional analytics
        <select
          value={choice}
          onChange={(e) => {
            localStorage.setItem("northline.analytics", e.target.value);
            setChoice(e.target.value);
          }}
        >
          <option value="unknown">No choice yet</option>
          <option value="denied">Decline</option>
          <option value="granted">Allow</option>
        </select>
      </label>
      <h2>Accessibility</h2>
      <label>
        <input
          type="checkbox"
          checked={motion}
          onChange={(e) => {
            setMotion(e.target.checked);
            document.documentElement.classList.toggle(
              "reduced",
              e.target.checked,
            );
            localStorage.setItem(
              "northline.motion",
              e.target.checked ? "reduced" : "default",
            );
          }}
        />{" "}
        Reduce motion
      </label>
    </section>
  );
}

const Context = createContext<{
  wallet: Wallet;
  refresh: () => Promise<boolean>;
} | null>(null);
function useDesk() {
  return useContext(Context)!;
}
function Desk() {
  const [wallet, set] = useState<Wallet>();
  const [failed, fail] = useState(false);
  const sequence = useRef(0);
  async function refresh() {
    const ticket = ++sequence.current;
    try {
      const data = await snapshot();
      if (ticket === sequence.current) {
        set(data);
        fail(false);
      }
      return true;
    } catch {
      if (ticket === sequence.current) fail(true);
      return false;
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  return (
    <>
      <header>
        <div className="bar">
          <Brand />
          <nav aria-label="Primary">
            <Link to="/" activeOptions={{ exact: true }}>
              Overview
            </Link>
            <Link to="/transactions">Transactions</Link>
            <Link to="/recipients">Recipients</Link>
            <Link to="/settings">Settings</Link>
          </nav>
          <span className="environment">
            <i />
            {__LOCAL__
              ? "Local network"
              : network.target === "ordinary"
                ? "Application subnet"
                : "Cloud Engine"}
          </span>
        </div>
      </header>
      <main>
        {failed && (
          <div className="notice" role="alert">
            Cannot refresh the wallet. Displayed records may be out of date.{" "}
            <button onClick={refresh}>Retry</button>
          </div>
        )}
        {wallet ? (
          <Context.Provider value={{ wallet, refresh }}>
            <Outlet />
          </Context.Provider>
        ) : (
          !failed && <p role="status">Loading wallet…</p>
        )}
        {wallet && (
          <footer>
            <span>Simulation only · No tokens move</span>
            {__LOCAL__ && <Link to="/sandbox">Developer sandbox</Link>}
            <button className="plain" onClick={refresh}>
              ↻ Refresh
            </button>
          </footer>
        )}
      </main>
    </>
  );
}

const root = createRootRoute({ component: Desk });
const base = { getParentRoute: () => root };
const overview = createRoute({
  ...base,
  path: "/",
  component: () => <Overview {...useDesk().wallet} />,
});
const transactions = createRoute({
  ...base,
  path: "/transactions",
  component: () => <Transactions {...useDesk().wallet} />,
});
const details = createRoute({
  ...base,
  path: "/transactions/$id",
  component: () => <Details {...useDesk()} id={details.useParams().id} />,
});
const recipients = createRoute({
  ...base,
  path: "/recipients",
  component: () => (
    <section className="panel narrow">
      <h1>Recipients</h1>
      <p>Select a demo account to send a payment.</p>
      <Contacts />
    </section>
  ),
});
const send = createRoute({
  ...base,
  path: "/send",
  validateSearch: (s: Record<string, unknown>) => ({
    to: s.to === 1 ? 1 : s.to === 2 ? 2 : 0,
  }),
  component: () => <Send {...useDesk()} to={send.useSearch().to} />,
});
const settings = createRoute({
  ...base,
  path: "/settings",
  component: Settings,
});
const Sandbox = __LOCAL__ ? lazy(() => import("./sandbox")) : null;
const sandbox = createRoute({
  ...base,
  path: "/sandbox",
  component: () =>
    Sandbox ? (
      <Suspense fallback="Loading…">
        <Sandbox {...useDesk()} />
      </Suspense>
    ) : (
      <Link to="/">Overview</Link>
    ),
});
const router = createRouter({
  history: createHashHistory(),
  routeTree: root.addChildren([
    overview,
    transactions,
    details,
    recipients,
    send,
    settings,
    ...(__LOCAL__ ? [sandbox] : []),
  ]),
});
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
document.documentElement.classList.toggle(
  "reduced",
  localStorage.getItem("northline.motion") === "reduced",
);
createRoot(document.getElementById("root")!).render(
  <RouterProvider router={router} />,
);
