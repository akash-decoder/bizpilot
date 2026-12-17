"use client";
import { useMemo, useState } from "react";
import { useStore } from "@/features/workspace/context";
import { Button, Metric, Modal, Alert, errorText } from "@/components/UI";
import { write } from "@/lib/store";
import { moneyField } from "@/lib/validation";
import { download } from "@/lib/download-csv";
import { comparePrices } from "@/features/prices";
export default function Rivals() {
  const {
    w,
    data: { products, prices },
    money,
    refresh,
  } = useStore();
  const [mode, setMode] = useState(""),
    [rival, setRival] = useState(""),
    [id, setProductId] = useState(""),
    [err, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const { rivals, product, alerts, drops, deals, priceFor } = useMemo(
    () => comparePrices(products, prices),
    [products, prices],
  );
  const columns = rival ? [rival] : rivals;
  const rows = products
    .filter(
      (p) =>
        (!id || p.id === id) &&
        columns.some((c) => priceFor(p.id, c) !== undefined),
    )
    .map((p) => ({
      p,
      values: columns.map((c) => priceFor(p.id, c)),
    }));
  const history = prices.filter(
    (p) => (!id || id === p.product_id) && (!rival || p.rival === rival),
  );
  async function change(f: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await f();
      await refresh();
      setMode("");
      setRival("");
      setProductId("");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="flex gap-2">
        <Button
          icon="add"
          primary
          disabled={!products.length}
          onClick={() => setMode("Add Competitor")}
        >
          Add Competitor
        </Button>
        <Button icon="group" onClick={() => setMode("Manage competitors")}>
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
                deals.length,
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
            onChange={(e) => setProductId(e.target.value)}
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
            onChange={(e) => setRival(e.target.value)}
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
              onClick={() => setMode("Update price")}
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
              {p.rival} sells {product(p)?.name} for{" "}
              {money((product(p)?.price ?? 0) - p.price)} less.
            </p>
          ))}
        </section>
      </div>
      {mode && (
        <Modal
          title={mode}
          close={() => {
            setMode("");
            setError("");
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
                  return setError("Check competitor name and price.");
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
