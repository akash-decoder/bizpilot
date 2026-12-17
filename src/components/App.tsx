"use client";
import BrandMark from "./BrandMark";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { validDomain } from "@/lib/domain";
import Link from "next/link";
import {
  cloud,
  empty,
  read,
  stores,
  workspace,
  consumeRecoveryRequest,
} from "@/lib/store";
import type { Workspace, Data } from "@/types";
import { Alert, Button, Icon, Modal, errorText } from "./UI";
const pages = [
  [
    "dashboard",
    "dashboard",
    "Dashboard Overview",
    "Overview",
    "Storefront performance and financial summary",
  ],
  [
    "products",
    "inventory_2",
    "Products List",
    "Products",
    "Manage your catalog, pricing, and inventory",
  ],
  [
    "competitors",
    "query_stats",
    "Competitor Analysis",
    "Rivals",
    "Price intelligence overview",
  ],
  [
    "website-health",
    "monitor_heart",
    "Website Health",
    "Health",
    "Monitor your website performance and find issues",
  ],
  ["settings", "settings", "Settings", "Settings", "Store & preferences"],
];
type Session = {
  user: string;
  email: string;
  w: Workspace;
  all: Workspace[];
  data: Data;
  money: (c: number) => string;
  refresh: () => Promise<void>;
  select: (id: string) => Promise<void>;
  signout: () => Promise<void>;
  theme: (dark: boolean) => void;
  dark: boolean;
  create: () => void;
};
const Context = createContext<Session | null>(null);
export function useStore() {
  return useContext(Context)!;
}
function Auth({
  start,
  recovery,
  done,
}: {
  start: () => void;
  recovery: boolean;
  done: () => void;
}) {
  const [mode, set] = useState("Sign in"),
    [message, msg] = useState(""),
    [busy, wait] = useState(false);
  const action = recovery ? "Set password" : mode;
  useEffect(() => {
    if (!cloud || recovery) return;
    const hash = new URLSearchParams(location.hash.slice(1));
    if (!hash.has("error")) return;
    // Never display arbitrary text from an email link or retain it in history.
    msg(
      hash.get("error_code") === "otp_expired"
        ? "This email link is invalid or expired. Request a new link and use the latest email."
        : "We could not verify this link. Please try again.",
    );
    history.replaceState(
      history.state,
      "",
      location.pathname + location.search,
    );
  }, [recovery]);
  return (
    <section className="skeuo-card panel w-full max-w-sm">
      <div className="flex items-center gap-3">
        <span className="brand">
          <BrandMark />
        </span>
        <h1>BizPilot</h1>
      </div>
      {!cloud ? (
        <>
          <h2>Workspace preview</h2>
          <p>
            Demo data stays in this browser. Use sample information only. Cloud
            sign-in is unavailable.
          </p>
          <Button primary onClick={start} icon="arrow_forward">
            Open local demo
          </Button>
        </>
      ) : (
        <>
          <h2>{action}</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!cloud) return;
              wait(true);
              msg("");
              const fd = new FormData(e.currentTarget),
                email = String(fd.get("email")).trim(),
                password = String(fd.get("password"));
              try {
                const auth = cloud.auth;
                if (recovery) {
                  const r = await auth.updateUser({ password });
                  if (r.error) throw r.error;
                  done();
                } else if (mode === "Register") {
                  const r = await auth.signUp({
                    email,
                    password,
                    options: { emailRedirectTo: location.origin + "/login" },
                  });
                  if (r.error) throw r.error;
                  if (!r.data.session)
                    msg("Check your email to confirm your account.");
                } else if (mode === "Reset password") {
                  const r = await auth.resetPasswordForEmail(email, {
                    redirectTo: location.origin + "/login",
                  });
                  if (r.error) throw r.error;
                  msg("Check your email for a reset link.");
                } else {
                  const r = await auth.signInWithPassword({ email, password });
                  if (r.error) throw r.error;
                }
              } catch (e) {
                msg(errorText(e));
              } finally {
                wait(false);
              }
            }}
          >
            {!recovery && (
              <label>
                Email
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                />
              </label>
            )}
            {action !== "Reset password" && (
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  required
                  minLength={8}
                  autoComplete={
                    action === "Sign in" ? "current-password" : "new-password"
                  }
                />
              </label>
            )}
            <Button primary disabled={busy} type="submit">
              {action}
            </Button>
          </form>
          {!recovery && (
            <div className="line">
              {["Sign in", "Register", "Reset password"]
                .filter((m) => m !== mode)
                .map((m) => (
                  <button
                    key={m}
                    onClick={() => {
                      set(m);
                      msg("");
                    }}
                  >
                    {m}
                  </button>
                ))}
            </div>
          )}
          <p role="status">{message}</p>
        </>
      )}
    </section>
  );
}
export function StoreForm({
  w,
  finish,
}: {
  w?: Workspace;
  finish: (id: string) => Promise<void>;
}) {
  const [err, set] = useState(""),
    [busy, wait] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<
          string,
          string
        >;
        set("");
        f.name = f.name.trim();
        f.domain = f.domain
          .toLowerCase()
          .trim()
          .replace(/^https?:\/\//, "")
          .replace(/\/$/, "");
        if (!f.name || (f.domain && !validDomain(f.domain)))
          return set("Enter a name and a valid domain, such as store.com.");
        wait(true);
        try {
          const result = await workspace(f, w?.id);
          await finish(result.id);
        } catch (e) {
          set(errorText(e));
        } finally {
          wait(false);
        }
      }}
    >
      <label>
        Business name
        <input name="name" required maxLength={100} defaultValue={w?.name} />
      </label>
      <label>
        Website domain
        <input name="domain" defaultValue={w?.domain} placeholder="store.com" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label>
          Country
          <input name="country" defaultValue={w?.country} maxLength={80} />
        </label>
        <label>
          Currency
          <select
            disabled={!!w}
            name="currency"
            defaultValue={w?.currency || "MYR"}
          >
            {"MYR USD BDT EUR GBP SGD INR AUD CAD".split(" ").map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Time zone
        <select
          name="timezone"
          defaultValue={
            w?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
          }
        >
          {Array.from(
            new Set([
              "UTC",
              Intl.DateTimeFormat().resolvedOptions().timeZone,
              ...Intl.supportedValuesOf("timeZone"),
            ]),
          ).map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <Alert message={err} />
      <Button type="submit" disabled={busy} primary>
        {w ? "Save settings" : "Create workspace"}
      </Button>
    </form>
  );
}
export default function App({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    router = useRouter(),
    [user, U] = useState<{ id: string; email?: string } | null>(),
    [dark, D] = useState(false),
    [all, A] = useState<Workspace[]>(),
    [w, W] = useState<Workspace>(),
    [data, S] = useState<Data>(empty),
    [err, E] = useState(""),
    [modal, M] = useState(""),
    [recovery, R] = useState(false);
  const generation = useRef(0);
  function theme(v: boolean) {
    D(v);
    document.documentElement.classList.toggle("dark", v);
    localStorage.setItem("theme", v ? "dark" : "light");
  }
  useEffect(() => {
    theme(localStorage.getItem("theme") === "dark");
    if (!cloud) {
      U(sessionStorage.demo ? { id: "demo", email: "Local demo" } : null);
      return;
    }
    const sub = cloud.auth.onAuthStateChange((event, s) => {
      const reset = consumeRecoveryRequest();
      if (event === "SIGNED_OUT") R(false);
      if (s && (event === "PASSWORD_RECOVERY" || reset)) R(true);
      U(s?.user ?? null);
    });
    return () => sub.data.subscription.unsubscribe();
  }, []);
  const uid = user?.id;
  const select = useCallback(
    async (id?: string) => {
      if (!uid) return;
      const n = ++generation.current;
      E("");
      try {
        const list = await stores(),
          chosen =
            list.find((x) => x.id === (id || localStorage.getItem(uid))) ||
            list[0];
        const d = chosen ? await read(chosen.id) : empty;
        if (generation.current !== n) return;
        if (chosen) localStorage.setItem(uid, chosen.id);
        A(list);
        W(chosen);
        S(d);
        M("");
      } catch (e) {
        if (generation.current !== n) return;
        E(errorText(e));
      }
    },
    [uid],
  );
  useEffect(() => {
    A(undefined);
    W(undefined);
    S(empty);
    M("");
    E("");
    if (uid) void select();
    return () => {
      generation.current++;
    };
  }, [uid, select]);
  useEffect(() => {
    if (user === null && path !== "/login") router.replace("/login");
    if (user && !recovery && path === "/login") router.replace("/dashboard");
  }, [user, path, recovery, router]);
  async function signout() {
    if (cloud) {
      const r = await cloud.auth.signOut({ scope: "local" });
      if (r.error) {
        E(r.error.message);
        return;
      }
    } else delete sessionStorage.demo;
    U(null);
  }
  const center = (body: React.ReactNode) => (
    <main className="min-h-dvh grid place-items-center p-4">{body}</main>
  );
  if (user === null || recovery)
    return center(
      <Auth
        start={() => {
          sessionStorage.demo = "1";
          U({ id: "demo", email: "Local demo" });
        }}
        recovery={recovery}
        done={() => R(false)}
      />,
    );
  if (err)
    return center(
      <section className="panel skeuo-card">
        <Alert message={err} />
        <Button onClick={() => select()}>Retry</Button>
        <Button onClick={signout}>Sign out</Button>
      </section>,
    );
  if (!user || !all || path === "/login")
    return center(
      <section className="text-center">
        <h1>BizPilot</h1>
        <p role="status">Opening workspace…</p>
      </section>,
    );
  if (!w)
    return center(
      <section className="skeuo-card panel max-w-md w-full">
        <h1>Create workspace</h1>
        <small>
          {user.email}
          {!cloud ? " · Browser storage only" : ""}
        </small>
        <StoreForm finish={select} />
        <button onClick={signout}>Sign out</button>
      </section>,
    );
  const page = pages.find((p) => path === "/" + p[0]) || pages[0];
  const fmt = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: w.currency,
    currencyDisplay: "narrowSymbol",
  });
  const low = data.products.filter((p) => p.stock < 10);
  const latest = new Map<string, (typeof data.prices)[number]>();
  const previous = new Map<string, number>();
  const priceById = new Map(data.products.map((p) => [p.id, p.price]));
  for (const p of data.prices) {
    const key = JSON.stringify([p.product_id, p.rival]);
    if (!latest.has(key)) latest.set(key, p);
    else if (!previous.has(key)) previous.set(key, p.price);
  }
  const deals = [...latest.entries()]
    .filter(
      ([key, p]) =>
        p.price < (previous.get(key) ?? 0) ||
        p.price < (priceById.get(p.product_id) ?? 0),
    )
    .map(([, p]) => p);
  const count = low.length + deals.length;
  const link = (p: string[], mobile = false) => (
    <Link
      prefetch={false}
      key={p[0]}
      href={"/" + p[0]}
      title={p[2]}
      aria-label={p[2]}
      aria-current={p === page ? "page" : undefined}
      className={
        "navitem " +
        (mobile
          ? "flex-col py-2 gap-1"
          : p[0] === "settings"
            ? "w-14 h-14 skeuo-btn"
            : "w-11 h-11") +
        (page === p ? " skeuo-btn-primary text-white" : "")
      }
    >
      <Icon name={p[1]} />
      {mobile && <span className="text-label-sm">{p[3]}</span>}
    </Link>
  );
  const brand = (
    <Link
      prefetch={false}
      className="brand"
      aria-label="BizPilot"
      href="/dashboard"
    >
      <BrandMark />
    </Link>
  );
  return (
    <Context.Provider
      value={{
        user: user.id,
        email: user.email || "",
        all,
        w,
        data,
        money: (c) => fmt.format(c / 100),
        select,
        refresh: () => select(w.id),
        signout,
        dark,
        theme,
        create: () => M("create"),
      }}
    >
      <div className="min-h-dvh lg:flex lg:gap-5 lg:p-5">
        <aside className="hidden lg:flex sticky top-5 h-[calc(100dvh-40px)] min-h-[490px] w-16 flex-col items-center justify-between py-1 shrink-0">
          <div className="grid gap-4">
            {brand}
            <div className="skeuo-well rounded-lg p-1 grid gap-1 justify-items-center">
              {[false, true].map((x) => (
                <button
                  key={String(x)}
                  onClick={() => theme(x)}
                  className={
                    "navitem h-10 w-10 " +
                    (dark === x ? "skeuo-btn-primary text-white" : "")
                  }
                  aria-label={x ? "Dark mode" : "Light mode"}
                >
                  <Icon name={x ? "dark_mode" : "light_mode"} />
                </button>
              ))}
            </div>
          </div>
          <nav className="skeuo-card w-14 p-1 rounded-lg grid gap-1 justify-items-center">
            {pages.slice(0, 4).map((p) => link(p))}
          </nav>
          {link(pages[4])}
        </aside>
        <div className="flex-1 min-w-0">
          <header className="line px-4 lg:px-3 pt-4 pb-2 lg:py-3">
            <div className="flex gap-2 items-center min-w-0">
              <div className="lg:hidden">{brand}</div>
              <div className="min-w-0">
                <h1>{page[2]}</h1>
                <small className="block truncate">
                  {w.name}
                  {!cloud ? " · Local demo" : ""}
                  <span className="hidden md:inline"> · {page[4]}</span>
                </small>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button
                className="max-lg:hidden"
                aria-label="Search"
                icon="search"
                onClick={() => M("Search")}
              />
              <Button
                className="lg:hidden"
                aria-label="Switch theme"
                icon={dark ? "light_mode" : "dark_mode"}
                onClick={() => theme(!dark)}
              />
              <Button
                className="relative"
                icon="notifications"
                aria-label="Notifications"
                onClick={() => M("Notifications")}
              >
                {count > 0 && (
                  <span className="absolute -right-1 -top-1 rounded-full bg-red-700 text-white text-xs px-1">
                    {count}
                  </span>
                )}
              </Button>
              <Button
                icon="account_circle"
                aria-label="Account"
                onClick={() => M("Account")}
              >
                <span className="hidden lg:block truncate max-w-40">
                  {user.email?.split("@")[0]}
                </span>
              </Button>
            </div>
          </header>
          <main
            key={w.id + path}
            className="enter flex flex-col gap-4 lg:gap-5 px-4 lg:px-3 pt-2 lg:pt-3 pb-28 lg:pb-4 max-w-[1440px] mx-auto"
          >
            {children}
          </main>
        </div>
        <nav className="lg:hidden fixed bottom-3 inset-x-3 z-40 skeuo-card p-1.5 rounded-lg grid grid-cols-5 gap-1">
          {pages.map((p) => link(p, true))}
        </nav>
        {modal && (
          <Modal
            title={modal === "create" ? "Create workspace" : modal}
            close={() => M("")}
          >
            {modal === "create" ? (
              <StoreForm finish={select} />
            ) : modal === "Account" ? (
              <>
                <p>{user.email}</p>
                <select
                  aria-label="Workspace"
                  value={w.id}
                  onChange={(e) => select(e.target.value)}
                >
                  {all.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
                <Button onClick={() => M("create")}>Create workspace</Button>
                <Button onClick={signout}>Sign out</Button>
              </>
            ) : modal === "Search" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  location.assign(
                    "/products?q=" +
                      encodeURIComponent(
                        String(new FormData(e.currentTarget).get("q")),
                      ),
                  );
                  M("");
                }}
              >
                <input
                  name="q"
                  aria-label="Search products"
                  placeholder="Product name or SKU"
                />
                <Button type="submit">Search products</Button>
              </form>
            ) : (
              <>
                {!count && "No alerts"}
                {low.map((p) => (
                  <Link
                    prefetch={false}
                    onClick={() => M("")}
                    key={p.id}
                    href={"/products?q=" + encodeURIComponent(p.sku)}
                  >
                    {p.name} · {p.stock} left
                  </Link>
                ))}
                {deals.map((p) => (
                  <Link
                    prefetch={false}
                    onClick={() => M("")}
                    key={p.id}
                    href="/competitors"
                  >
                    {p.rival} price alert for{" "}
                    {data.products.find((x) => x.id === p.product_id)?.name}
                  </Link>
                ))}
              </>
            )}
          </Modal>
        )}
      </div>
    </Context.Provider>
  );
}

