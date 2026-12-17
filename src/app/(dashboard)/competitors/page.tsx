"use client";
import { useState } from "react";
import { useStore } from "@/components/App";
import { Button, Metric, Modal, Alert, errorText } from "@/components/UI";
import { write } from "@/lib/store";
import { moneyField } from "@/lib/validation";
import { download } from "@/features/Products";
import type { Price } from "@/types";
export default function Rivals() {
  const {
    w,
    data: { products, prices },
    money,
    refresh,
  } = useStore();
  const [mode, M] = useState(""),
    [rival, R] = useState(""),
    [id, I] = useState(""),
    [err, E] = useState(""),
    [busy, B] = useState(false);
  const rivals = Array.from(new Set(prices.map((p) => p.rival)));
  const recent = new Map<string, Price[]>();
  for (const p of prices) {
    const k = p.product_id + p.rival;
    const list = recent.get(k) || [];
    list.push(p);
    recent.set(k, list);
  }
  const latest = Array.from(recent.values());
  const drops = latest.filter(([a, b]) => b && a.price < b.price);
  const product = (p: Price) => products.find((x) => x.id === p.product_id)!;
  const alerts = latest.filter(([p]) => p.price < (product(p)?.price ?? 0));
  const columns = rival ? [rival] : rivals;
  const rows = products
    .filter(
      (p) => (!id || p.id === id) && columns.some((c) => recent.has(p.id + c)),
    )
    .map((p) => ({
      p,
      values: columns.map((c) => recent.get(p.id + c)?.[0].price),
    }));
  const history = prices.filter(
    (p) => (!id || id === p.product_id) && (!rival || p.rival === rival),
  );
  async function change(f: () => Promise<void>) {
    B(true);
    E("");
    try {
      await f();
      await refresh();
      M("");
      R("");
      I("");
    } catch (e) {
      E(errorText(e));
    } finally {
      B(false);
    }
  }
  return (
    <>
      <div className="flex gap-2">
        <Button
          icon="add"
          primary
          disabled={!products.length}
          onClick={() => M("Add Competitor")}
        >
          Add Competitor
        </Button>
        <Button icon="group" onClick={() => M("Manage competitors")}>
          Manage
        </Button>
      </div>
      {!products.length && (
        <p>Add a product in Products List to track competitor prices.</p>
      )}
      <section className="summary">
        {["Rivals", "Products", "Price Drops", "Alerts"].map((label, i) => (
          <Metric
            key={label}
            label={label}
            value={
              [
                rivals.length,
                new Set(prices.map((p) => p.product_id)).size,
                drops.length,
                new Set([...drops, ...alerts].map(([p]) => p.id)).size,
              ][i]
            }
            icon={
              ["storefront", "deployed_code", "sell", "notifications_active"][i]
            }
          />
        ))}
      </section>
      <section className="panel skeuo-card">
        <div className="line">
          <h2>Price Comparison</h2>
          <Button
            icon="download"
            disabled={!rows.length}
            onClick={() =>
              download(
                rows.map(({ p, values }) =>
                  Object.fromEntries([
                    ["Product", p.name],
                    ["SKU", p.sku],
                    ["My price", p.price / 100],
                    ...columns.map((c, i) => [
                      "Rival " + c,
                      values[i] === undefined ? "" : values[i]! / 100,
                    ]),
                  ]),
                ),
                "comparison",
              )
            }
          >
            CSV
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-2 md:flex">
          <select
            value={id}
            aria-label="Products"
            onChange={(e) => I(e.target.value)}
          >
            <option value="">All Products</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.sku}
              </option>
            ))}
          </select>
          <select
            value={rival}
            aria-label="Competitors"
            onChange={(e) => R(e.target.value)}
          >
            <option value="">All Competitors</option>
            {rivals.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  {[
                    "Product",
                    "My Price",
                    ...columns,
                    "Difference vs. lowest",
                  ].map((x, i) => (
                    <th key={i}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ p, values }) => {
                  const gap =
                    p.price - Math.min(...values.map((v) => v ?? Infinity));
                  return (
                    <tr key={p.id}>
                      <td>
                        {p.name} · {p.sku}
                      </td>
                      <td>{money(p.price)}</td>
                      {values.map((v, i) => (
                        <td key={i}>{v === undefined ? "—" : money(v)}</td>
                      ))}
                      <td
                        className={
                          gap > 0
                            ? "text-warning dark:text-warning-container"
                            : ""
                        }
                      >
                        {gap > 0 ? "+" : ""}
                        {money(gap)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No matching prices recorded.</p>
        )}
      </section>
      <div className="grid lg:grid-cols-2 gap-5">
        <section className="panel skeuo-card">
          <div className="line">
            <h2>Price History</h2>
            <Button
              disabled={!products.length}
              onClick={() => M("Update price")}
            >
              Update price
            </Button>
          </div>
          {!history.length && "No history yet."}
          <div className="grid gap-3 max-h-80 overflow-auto">
            {history.map((p) => (
              <div className="line" key={p.id}>
                <div>
                  {p.rival} · {product(p)?.name}
                  <small className="block">
                    {new Date(p.created_at).toLocaleString(undefined, {
                      timeZone: w.timezone,
                    })}
                  </small>
                </div>
                {money(p.price)}
              </div>
            ))}
          </div>
        </section>
        <section className="panel skeuo-card">
          <h2>Price Alerts</h2>
          {!alerts.length && !drops.length && "No price alerts."}
          {drops.map(([p, b]) => (
            <p key={p.id}>
              {p.rival} dropped {product(p)?.name} from {money(b.price)} to{" "}
              {money(p.price)}.
            </p>
          ))}
          {alerts.map(([p]) => (
            <p key={"a" + p.id}>
              {p.rival} sells {product(p).name} for{" "}
              {money(product(p).price - p.price)} less.
            </p>
          ))}
        </section>
      </div>
      {mode && (
        <Modal
          title={mode}
          close={() => {
            M("");
            E("");
          }}
        >
          {mode === "Manage competitors" ? (
            <>
              {!prices.length && "No competitors yet."}
              {prices.map((p) => (
                <div className="line" key={p.id}>
                  <span>
                    {p.rival} · {product(p)?.sku} · {money(p.price)}
                    <small className="block">
                      {new Date(p.created_at).toLocaleString(undefined, {
                        timeZone: w.timezone,
                      })}
                    </small>
                  </span>
                  <Button
                    disabled={busy}
                    icon="delete"
                    aria-label="Delete price"
                    onClick={() => {
                      if (confirm("Delete this price record?"))
                        void change(() => write(w.id, "prices", null, p.id));
                    }}
                  />
                </div>
              ))}
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const r = String(f.get("rival")).trim(),
                  price = moneyField.safeParse(f.get("price"));
                if (!r || !price.success)
                  return E("Check competitor name and price.");
                void change(() =>
                  write(w.id, "prices", {
                    rival:
                      rivals.find((x) => x.toLowerCase() === r.toLowerCase()) ||
                      r,
                    product_id: String(f.get("product")),
                    price: price.data,
                  }),
                );
              }}
            >
              <label>
                Competitor name
                <input
                  required
                  name="rival"
                  list="rivals"
                  maxLength={100}
                  defaultValue={rival}
                />
                <datalist id="rivals">
                  {rivals.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </datalist>
              </label>
              <label>
                Product
                <select name="product" defaultValue={id || products[0]?.id}>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.sku}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Price ({w.currency})
                <input name="price" type="number" min="0" step=".01" required />
              </label>
              <Button primary disabled={busy} type="submit">
                Save price
              </Button>
            </form>
          )}
          <Alert message={err} />
        </Modal>
      )}
    </>
  );
}
