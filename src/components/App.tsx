"use client";
import { comparePrices } from "@/features/prices";
import { useMemo, useState, useEffect, useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import BrandMark from "./BrandMark";
import AuthPanel from "@/features/auth/AuthPanel";
import StoreForm from "@/features/workspace/StoreForm";
import { WorkspaceContext } from "@/features/workspace/context";
import { useWorkspace } from "@/features/workspace/useWorkspace";
import { cloud, consumeRecoveryRequest } from "@/lib/supabase/client";
import { Alert, Button, Icon, Modal } from "./UI";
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
export default function App({ children }: { children: React.ReactNode }) {
  const path = usePathname(),
    router = useRouter(),
    [user, setUser] = useState<{ id: string; email?: string } | null>(),
    [dark, setDark] = useState(false),
    [modal, setModal] = useState(""),
    [recovery, setRecovery] = useState(false);
  const closeModal = useCallback(() => setModal(""), []);
  const { all, w, data, err, select, setError } = useWorkspace(
    user?.id,
    closeModal,
  );
  const { low, deals, product } = useMemo(
    () => ({
      low: data.products.filter((p) => p.stock < 10),
      ...comparePrices(data.products, data.prices),
    }),
    [data],
  );
  function theme(v: boolean) {
    setDark(v);
    document.documentElement.classList.toggle("dark", v);
    localStorage.setItem("theme", v ? "dark" : "light");
  }
  useEffect(() => {
    theme(localStorage.getItem("theme") === "dark");
    if (!cloud) {
      setUser(sessionStorage.demo ? { id: "demo", email: "Local demo" } : null);
      return;
    }
    const sub = cloud.auth.onAuthStateChange((event, s) => {
      const reset = consumeRecoveryRequest();
      if (event === "SIGNED_OUT") setRecovery(false);
      if (s && (event === "PASSWORD_RECOVERY" || reset)) setRecovery(true);
      setUser(s?.user ?? null);
    });
    return () => sub.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (user === null && path !== "/login") router.replace("/login");
    if (user && !recovery && path === "/login") router.replace("/dashboard");
  }, [user, path, recovery, router]);
  async function signout() {
    if (cloud) {
      const r = await cloud.auth.signOut({ scope: "local" });
      if (r.error) {
        setError(r.error.message);
        return;
      }
    } else delete sessionStorage.demo;
    setUser(null);
  }
  const center = (body: React.ReactNode) => (
    <main className="min-h-dvh grid place-items-center p-4">{body}</main>
  );
  if (user === null || recovery)
    return center(
      <AuthPanel
        start={() => {
          sessionStorage.demo = "1";
          setUser({ id: "demo", email: "Local demo" });
        }}
        recovery={recovery}
        done={() => setRecovery(false)}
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
    <WorkspaceContext.Provider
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
        create: () => setModal("create"),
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
                onClick={() => setModal("Search")}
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
                onClick={() => setModal("Notifications")}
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
                onClick={() => setModal("Account")}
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
            close={() => setModal("")}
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
                <Button onClick={() => setModal("create")}>
                  Create workspace
                </Button>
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
                  setModal("");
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
                    onClick={() => setModal("")}
                    key={p.id}
                    href={"/products?q=" + encodeURIComponent(p.sku)}
                  >
                    {p.name} · {p.stock} left
                  </Link>
                ))}
                {deals.map((p) => (
                  <Link
                    prefetch={false}
                    onClick={() => setModal("")}
                    key={p.id}
                    href="/competitors"
                  >
                    {p.rival} price alert for {product(p)?.name}
                  </Link>
                ))}
              </>
            )}
          </Modal>
        )}
      </div>
    </WorkspaceContext.Provider>
  );
}
