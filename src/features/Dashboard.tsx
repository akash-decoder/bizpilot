"use client";
import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/components/App";
import { Button, Metric, Modal, Alert, errorText } from "@/components/UI";
import { write } from "@/lib/store";

import { Picture, Status } from "@/components/ProductDisplay";
import type { Entry } from "@/types";
const identity = (e: Entry) => e.product_id ?? e.original_product_id ?? e.id;
const sum = (items: Entry[]) => items.reduce((a, e) => a + Number(e.amount), 0);
export default function Dashboard() {
  const {
    data: { entries, products },
    w,
    money,
    refresh,
  } = useStore();
  const [months, N] = useState(6),
    [mode, M] = useState(""),
    [err, E] = useState(""),
    [busy, B] = useState(false);
  const format = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: w.timezone,
  });
  const key = (date: Date) => format.format(date).slice(0, 7);
  const today = key(new Date()),
    [year, month] = today.split("-").map(Number);
  const sales = entries.filter((e) => e.kind === "sale"),
    pending = entries.filter((e) => e.kind === "pending");
  const current = (e: Entry) => key(new Date(e.created_at)) === today;
  const recent = sales.filter(current),
    revenue = sum(recent);
  const series = Array.from({ length: months }, (_, i) => {
    const d = new Date(Date.UTC(year, month - months + i, 1));
    return {
      label: d.toLocaleDateString("en", { month: "short", timeZone: "UTC" }),
      value: sum(
        sales.filter(
          (e) => key(new Date(e.created_at)) === d.toISOString().slice(0, 7),
        ),
      ),
    };
  });
  const last = series.at(-2)!.value,
    max = Math.max(100, ...series.map((m) => m.value));
  const points = series.map((m, i) => [
    (i * 500) / (months - 1),
    160 - (m.value * 150) / max,
  ]);
  const buyers = new Set(recent.map((e) => e.label)),
    repeat = [...buyers].filter(
      (c) => sales.filter((e) => e.label === c).length > 1,
    ).length;
  const first = [...buyers].filter(
    (c) => !sales.some((e) => e.label === c && !current(e)),
  ).length;
  const top = Array.from(new Set(recent.map((e) => identity(e))))
    .map((id) => {
      const items = recent.filter((e) => identity(e) === id);
      return {
        id,
        p: products.find((x) => x.id === id),
        name: items[0].product_name,
        sku: items[0].product_sku,
        count: items.reduce((s, e) => s + e.quantity, 0),
        amount: sum(items),
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  async function transact(fn: () => Promise<void>) {
    B(true);
    E("");
    try {
      await fn();
      await refresh();
      M("");
    } catch (e) {
      E(errorText(e));
    } finally {
      B(false);
    }
  }
  return (
    <>
      <section className="grid xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5 grid grid-cols-2 gap-3 lg:gap-5">
          <Metric
            label="Total Revenue"
            icon="payments"
            value={money(revenue)}
            note="This month"
          />
          <Metric
            label="Total Sales"
            icon="shopping_bag"
            value={recent.length}
            note="Completed orders"
          />
          <Metric
            label="Monthly Growth"
            icon="trending_up"
            value={last ? ((revenue / last - 1) * 100).toFixed(1) + "%" : "—"}
            note="vs. prior month"
          />
          <Metric
            label="Pending Orders"
            icon="local_shipping"
            value={pending.length}
            note="Awaiting dispatch"
          />
        </div>
        <article className="panel skeuo-card xl:col-span-7 justify-between">
          <div className="line">
            <div>
              <h2>Financial Analytics</h2>
              <small>
                Total Revenue ({series[0].label} – {series.at(-1)?.label} {year}
                )
              </small>
            </div>
            <div className="skeuo-well p-1 rounded-md flex">
              {[6, 12].map((n) => (
                <button
                  key={n}
                  className={
                    "px-3 py-1 rounded-sm " + (months === n ? "skeuo-btn" : "")
                  }
                  onClick={() => N(n)}
                >
                  {n === 6 ? "6M" : "1Y"}
                </button>
              ))}
            </div>
          </div>
          <div className="skeuo-chart-well rounded-md p-4 flex gap-3 text-light-primary dark:text-dark-primary">
            <div className="flex flex-col justify-between pb-6 text-[10px]">
              {[1, 0.75, 0.5, 0.25, 0].map((t) => (
                <span key={t}>
                  {new Intl.NumberFormat("en", { notation: "compact" }).format(
                    (max * t) / 100,
                  )}
                </span>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <svg
                key={months}
                className="w-full h-40 lg:h-48 overflow-visible enter"
                viewBox="0 0 500 170"
                preserveAspectRatio="none"
                role="img"
                aria-label="Monthly revenue"
              >
                <defs>
                  <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#005b8d" stopOpacity=".28" />
                    <stop offset="1" stopColor="#005b8d" stopOpacity=".02" />
                  </linearGradient>
                </defs>
                {[10, 47.5, 85, 122.5, 160].map((y) => (
                  <path
                    key={y}
                    d={"M0 " + y + "h500"}
                    stroke="currentColor"
                    opacity=".2"
                    strokeDasharray="4 4"
                  />
                ))}
                <polygon
                  points={"0,160 " + points.join(" ") + " 500,160"}
                  fill="url(#fill)"
                />
                <polyline
                  points={points.join(" ")}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                />
                {points.map(([x, y], i) => (
                  <circle
                    key={x}
                    cx={x}
                    cy={y}
                    r="4"
                    fill="white"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <title>
                      {series[i].label} {money(series[i].value)}
                    </title>
                  </circle>
                ))}
              </svg>
              <div className="line text-[10px]">
                {series.map((m, i) => (
                  <span
                    key={i}
                    className={months === 12 && i % 2 ? "hidden sm:inline" : ""}
                  >
                    {m.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="line">
            <small>{months}-month total</small>
            <strong>{money(series.reduce((s, m) => s + m.value, 0))}</strong>
          </div>
        </article>
      </section>
      <section className="grid xl:grid-cols-12 gap-5">
        <article className="panel skeuo-card xl:col-span-7">
          <div className="line">
            <h2>Most Selling Products</h2>
            <Link prefetch={false} className="btn skeuo-btn" href="/products">
              View All
            </Link>
          </div>
          {top.map((r) => (
            <div key={r.id} className="line">
              <Picture p={r.p} />
              <div className="flex-1">
                <strong>{r.name}</strong> <small>{r.sku ?? r.p?.sku}</small>
                <small className="block">{r.count} sold</small>
              </div>
              <strong>{money(r.amount)}</strong>
              {r.p && <Status p={r.p} />}
            </div>
          ))}
          {!top.length && (
            <div className="skeuo-chart-well flex-1 rounded-md grid place-content-center justify-items-center gap-3 p-6">
              <p>
                {products.length
                  ? "No completed orders this month."
                  : "Your catalog is empty."}
              </p>
              {!products.length && (
                <Link
                  prefetch={false}
                  className="btn skeuo-btn-primary text-white"
                  href="/products"
                >
                  Add Product
                </Link>
              )}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              primary
              icon="add"
              disabled={!products.length}
              onClick={() => M("Record order")}
            >
              Record order
            </Button>
            <Button onClick={() => M("Add expense")}>Add expense</Button>
            <Button onClick={() => M("Activity")}>
              Activity ({entries.length})
            </Button>
          </div>
          <small>
            Expenses this month ·{" "}
            {money(
              sum(entries.filter((e) => e.kind === "expense" && current(e))),
            )}
          </small>
        </article>
        <div className="xl:col-span-5 grid grid-cols-2 gap-3 lg:gap-5">
          <Metric
            label="Repeated Customers"
            icon="group"
            value={repeat}
            note="Returning buyers"
          />
          <Metric
            label="New Customers"
            icon="person_add"
            value={first}
            note="First order this month"
          />
          <Metric
            label="Average Order Value"
            icon="receipt_long"
            value={money(Math.round(revenue / (recent.length || 1)))}
            note="Completed orders"
          />
          <Metric
            label="Total Products"
            icon="inventory_2"
            value={products.length}
            note={
              products.filter((x) => x.stock < 10).length +
              " low or out of stock"
            }
          />
        </div>
      </section>
      {mode && (
        <Modal
          title={mode}
          close={() => {
            if (!busy) {
              M("");
              E("");
            }
          }}
        >
          {mode === "Activity" ? (
            <>
              {!entries.length && "No transactions yet."}
              {entries.map((e) => (
                <div className="line" key={e.id}>
                  <div>
                    {e.label} · {money(e.amount)}
                    <small className="block">
                      {e.kind} {e.product_name} ·{" "}
                      {format.format(new Date(e.created_at))}
                      {e.kind !== "expense" && (
                        <>
                          {" "}
                          ·{" "}
                          {e.product_sku ??
                            products.find((p) => p.id === e.product_id)
                              ?.sku}{" "}
                          · Qty {e.quantity} · #{e.id.slice(0, 8)}
                        </>
                      )}
                    </small>
                  </div>
                  {e.kind === "pending" && (
                    <Button
                      disabled={busy}
                      onClick={() =>
                        transact(() =>
                          write(w.id, "entries", { kind: "sale" }, e.id),
                        )
                      }
                    >
                      Complete
                    </Button>
                  )}
                </div>
              ))}
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void transact(async () => {
                  const label = String(f.get("label")).trim();
                  if (!label) throw Error("Enter a label.");
                  const expense = mode === "Add expense";
                  const amount = expense
                    ? (await import("@/lib/validation")).moneyField.safeParse(
                        f.get("amount"),
                      )
                    : null;
                  if (amount && (!amount.success || amount.data < 1))
                    throw Error(
                      "Enter an amount of at least 0.01 with up to two decimals.",
                    );
                  await write(w.id, "entries", {
                    kind: expense
                      ? "expense"
                      : f.has("pending")
                        ? "pending"
                        : "sale",
                    label,
                    product_id: expense ? null : String(f.get("product")),
                    quantity: expense ? 1 : Number(f.get("qty")),
                    amount: amount?.success ? amount.data : 0,
                  });
                });
              }}
            >
              <label>
                {mode === "Add expense" ? "Description" : "Customer name or ID"}
                <input name="label" required maxLength={120} />
              </label>
              {mode === "Add expense" ? (
                <label>
                  Amount
                  <input
                    type="number"
                    min=".01"
                    step=".01"
                    name="amount"
                    required
                  />
                </label>
              ) : (
                <>
                  <select name="product" aria-label="Product">
                    {products.map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name} · {p.sku} · {money(p.price)} · {p.stock} left
                      </option>
                    ))}
                  </select>
                  <label>
                    Quantity
                    <input
                      type="number"
                      name="qty"
                      min={1}
                      max={100000}
                      defaultValue={1}
                      required
                    />
                  </label>
                  <label className="flex-row">
                    <input type="checkbox" name="pending" />
                    Pending dispatch (reserves stock)
                  </label>
                </>
              )}
              <Button primary type="submit" disabled={busy}>
                Save
              </Button>
            </form>
          )}
          <Alert message={err} />
        </Modal>
      )}
    </>
  );
}
