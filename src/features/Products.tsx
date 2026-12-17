"use client";
import { useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import { useStore } from "@/components/App";
import { Picture, Status } from "@/components/ProductDisplay";
import { Button, Icon, Metric, Modal, Alert, errorText } from "@/components/UI";
import { cloud, write, stock } from "@/lib/store";
import { productSchema } from "@/lib/validation";
import type { Product } from "@/types";
import Papa from "papaparse";
function csvText(text: string) {
  return /^[=+@'\t\r-]/.test(text) ? "'" + text : text;
}
export function download(rows: object[], name: string) {
  const a = document.createElement("a");
  a.download = name + ".csv";
  a.href = URL.createObjectURL(
    new Blob([Papa.unparse(rows, { escapeFormulae: true })], {
      type: "text/csv",
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function photo(file: File) {
  if (
    file.size > 5000000 ||
    !["image/jpeg", "image/webp", "image/png"].includes(file.type)
  )
    throw Error("Choose PNG, JPEG or WebP up to 5 MB.");
  const img = await createImageBitmap(file),
    c = document.createElement("canvas");
  c.width = c.height = 240;
  const side = Math.min(img.width, img.height);
  c.getContext("2d")!.drawImage(
    img,
    (img.width - side) / 2,
    (img.height - side) / 2,
    side,
    side,
    0,
    0,
    240,
    240,
  );
  img.close();
  return c.toDataURL("image/jpeg", 0.75);
}
export default function Products() {
  const {
    w,
    data: { products: list },
    refresh,
    money,
  } = useStore();
  const [q, Q] = useState(""),
    [cat, C] = useState(""),
    [status, F] = useState(""),
    [sort, O] = useState("Newest"),
    [page, P] = useState(0),
    [mode, M] = useState(""),
    [p, X] = useState<Product>(),
    [err, E] = useState(""),
    [busy, B] = useState(false),
    [selection, L] = useState<string[]>([]);
  const params = useSearchParams();
  useEffect(() => {
    Q(params.get("q") || "");
    C("");
    F("");
    P(0);
    L([]);
  }, [params]);
  function open(m: string, item?: Product) {
    X(item);
    M(m);
    E("");
  }
  const rows = list
    .filter(
      (p) =>
        (!cat || p.category === cat) &&
        (!status || stock(p) === status) &&
        (p.name + " " + p.sku).toLowerCase().includes(q.toLowerCase().trim()),
    )
    .sort((a, b) =>
      sort === "Newest"
        ? 0
        : sort === "Price high to low"
          ? b.price - a.price
          : a.stock - b.stock,
    );
  const n = Math.min(page, Math.max(0, Math.ceil(rows.length / 8) - 1)),
    visible = rows.slice(n * 8, n * 8 + 8);
  const output = selection.length
    ? list.filter((x) => selection.includes(x.id))
    : rows;
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    B(true);
    E("");
    try {
      if (mode === "Delete product") {
        if (cloud && !("expected_stock" in p!))
          throw Error(
            "Deletion paused until the sales history upgrade is installed. Refresh after the upgrade.",
          );
        await write(w.id, "products", null, p!.id);
      } else if (mode === "Import CSV") {
        const file = f.get("csv") as File;
        if (file.size > 1000000) throw Error("CSV must be under 1 MB.");
        const parsed = Papa.parse(await file.text(), {
          header: true,
          skipEmptyLines: "greedy",
          transformHeader: (h) => h.trim().toLowerCase(),
        });
        if (
          parsed.errors.length ||
          !parsed.data.length ||
          parsed.data.length > 500
        )
          throw Error("Use a valid CSV with 1 to 500 products.");
        const items = parsed.data.map((x, i) => {
          // Reverse one layer of spreadsheet escaping on our own exports only.
          const row = x as Record<string, string>;
          if (row.bizpilot_format === "v1")
            for (const field of ["sku", "name", "category"]) {
              if (row[field]?.startsWith("'")) row[field] = row[field].slice(1);
            }
          const r = productSchema.safeParse(row);
          if (!r.success)
            throw Error(
              "Check row " +
                (i + 2) +
                " field " +
                String(r.error.issues[0].path[0]),
            );
          return { ...r.data, image: "" };
        });
        await write(w.id, "products", items);
      } else {
        const parsed = productSchema.safeParse(Object.fromEntries(f));
        if (!parsed.success)
          throw Error(
            "Check " +
              String(parsed.error.issues[0].path[0]) +
              " and try again.",
          );
        const file = f.get("image") as File;
        const values = {
          ...parsed.data,
          image: file.size
            ? await photo(file)
            : f.has("remove")
              ? ""
              : p?.image || "",
        };
        if (p) {
          const patch = Object.fromEntries(
            Object.entries(values).filter(
              ([k, v]) => p[k as keyof Product] !== v,
            ),
          );
          if (Object.keys(patch).length)
            await write(
              w.id,
              "products",
              patch,
              p.id,
              "stock" in patch ? p.stock : undefined,
              "expected_stock" in p,
            );
        } else await write(w.id, "products", values);
      }
      await refresh();
      M("");
      L([]);
      P(0);
      Q("");
      F("");
      C("");
      O("Newest");
    } catch (e) {
      E(errorText(e));
    } finally {
      B(false);
    }
  }
  const actions = (r: Product) => (
    <div className="flex gap-1 justify-end">
      <Button
        aria-label={"Edit " + r.name}
        icon="edit"
        onClick={() => open("Edit product", r)}
      />
      <Button
        aria-label={"Delete " + r.name}
        icon="delete"
        onClick={() => open("Delete product", r)}
      />
    </div>
  );
  return (
    <>
      <div className="flex flex-wrap gap-2 lg:gap-3">
        <Button primary icon="add" onClick={() => open("Add Product")}>
          Add Product
        </Button>
        <Button icon="upload" onClick={() => open("Import CSV")}>
          Import<span className="hidden sm:inline"> CSV</span>
        </Button>
        <Button
          icon="download"
          disabled={!output.length}
          onClick={() =>
            download(
              output.map(({ name, sku, category, price, cost, stock }) => ({
                name: csvText(name),
                sku: csvText(sku),
                category: csvText(category),
                bizpilot_format: "v1",
                price: (price / 100).toFixed(2),
                cost: (cost / 100).toFixed(2),
                stock,
              })),
              "products",
            )
          }
        >
          Export
          {selection.length ? (
            " (" + selection.length + ")"
          ) : (
            <span className="hidden sm:inline"> CSV</span>
          )}
        </Button>
      </div>
      <div className="summary">
        {["Total Products", "Active Products", "Low Stock", "Out of Stock"].map(
          (s, i) => (
            <Metric
              key={s}
              label={s}
              icon={["layers", "check_circle", "warning", "inventory"][i]}
              value={
                i
                  ? list.filter((x) => stock(x) === (i === 1 ? "In Stock" : s))
                      .length
                  : list.length
              }
            />
          ),
        )}
      </div>
      <section className="panel skeuo-card">
        <div className="line">
          <h2>Product Inventory</h2>
          <small>
            {rows.length} {rows.length === 1 ? "product" : "products"}
          </small>
        </div>
        <div className="grid grid-cols-2 md:flex gap-2" onChange={() => P(0)}>
          <input
            className="col-span-2 flex-1"
            type="search"
            aria-label="Search products"
            placeholder="Search products or SKU"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          {[
            [
              cat,
              C,
              "All Categories",
              ...new Set(list.map((r) => r.category).filter(Boolean)),
            ],
            [status, F, "All Status", "In Stock", "Low Stock", "Out of Stock"],
            [sort, O, "Newest", "Price high to low", "Stock low to high"],
          ].map(([v, set, ...opts], i) => (
            <select
              key={i}
              aria-label={String(opts[0])}
              className={i === 2 ? "col-span-2" : ""}
              value={String(v)}
              onChange={(e) => (set as typeof Q)(e.target.value)}
            >
              {opts.map((x, j) => (
                <option key={j} value={!j && i !== 2 ? "" : String(x)}>
                  {i === 2 ? "Sort: " : ""}
                  {String(x)}
                </option>
              ))}
            </select>
          ))}
        </div>
        {!rows.length ? (
          <div className="skeuo-chart-well rounded-md text-center p-10">
            {list.length
              ? "No products match these filters."
              : "Add your first product or import a CSV."}
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>
                      <input
                        type="checkbox"
                        aria-label="Select page"
                        checked={visible.every((x) => selection.includes(x.id))}
                        onChange={(e) =>
                          L(
                            e.target.checked
                              ? Array.from(
                                  new Set([
                                    ...selection,
                                    ...visible.map((x) => x.id),
                                  ]),
                                )
                              : selection.filter(
                                  (id) => !visible.some((x) => x.id === id),
                                ),
                          )
                        }
                      />
                    </th>
                    {[
                      "Product",
                      "SKU",
                      "Category",
                      "Price",
                      "Cost",
                      "Stock",
                      "Status",
                      "Actions",
                    ].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={"Select " + r.name}
                          checked={selection.includes(r.id)}
                          onChange={(e) =>
                            L(
                              e.target.checked
                                ? [...selection, r.id]
                                : selection.filter((x) => x !== r.id),
                            )
                          }
                        />
                      </td>
                      <td>
                        <div className="flex items-center gap-3 font-semibold">
                          <Picture p={r} />
                          {r.name}
                        </div>
                      </td>
                      <td className="font-mono text-mono-sm">{r.sku}</td>
                      <td>{r.category}</td>
                      <td>{money(r.price)}</td>
                      <td>{money(r.cost)}</td>
                      <td>{r.stock}</td>
                      <td>
                        <Status p={r} />
                      </td>
                      <td>{actions(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:hidden grid gap-4">
              {visible.map((r) => (
                <article
                  className="grid gap-2 border-b border-gray-400/40 pb-3"
                  key={r.id}
                >
                  <div className="line">
                    <Picture p={r} />
                    <div className="flex-1 min-w-0 break-words">
                      <strong>{r.name}</strong>
                      <small className="block">
                        {r.sku}
                        {r.category ? " · " + r.category : ""}
                      </small>
                    </div>
                    <Status p={r} />
                  </div>
                  <div className="line text-xs">
                    <span>
                      {money(r.price)} · Stock {r.stock}
                    </span>
                    {actions(r)}
                  </div>
                </article>
              ))}
            </div>
            <div className="line">
              <small>
                {n * 8 + 1}–{n * 8 + visible.length} of {rows.length}
              </small>
              <div className="flex gap-2">
                <Button
                  aria-label="Previous"
                  disabled={!n}
                  icon="chevron_left"
                  onClick={() => P(n - 1)}
                />
                <Button
                  aria-label="Next"
                  disabled={(n + 1) * 8 >= rows.length}
                  icon="chevron_right"
                  onClick={() => P(n + 1)}
                />
              </div>
            </div>
          </>
        )}
      </section>
      {mode && (
        <Modal
          title={mode}
          close={() => {
            if (!busy) M("");
          }}
        >
          <form onSubmit={submit}>
            {mode === "Delete product" ? (
              <p>
                Delete {p?.name} and its competitor prices? Sales history will
                remain.
              </p>
            ) : mode === "Import CSV" ? (
              <>
                <p>
                  Use columns name, sku, category, price, cost, stock. Prices
                  are in {w.currency}. Duplicate SKUs cancel the entire import.
                </p>
                <input type="file" accept=".csv" name="csv" required />
              </>
            ) : (
              <>
                <label>
                  Product name
                  <input
                    required
                    name="name"
                    maxLength={120}
                    defaultValue={p?.name}
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label>
                    SKU
                    <input
                      required
                      name="sku"
                      maxLength={64}
                      defaultValue={p?.sku}
                    />
                  </label>
                  <label>
                    Category
                    <input
                      name="category"
                      maxLength={80}
                      defaultValue={p?.category}
                    />
                  </label>
                  {(["price", "cost", "stock"] as const).map((k) => (
                    <label key={k} className="capitalize">
                      {k} {k !== "stock" && "(" + w.currency + ")"}
                      <input
                        type="number"
                        min="0"
                        step={k === "stock" ? 1 : 0.01}
                        required
                        name={k}
                        defaultValue={
                          p
                            ? p[k] / (k === "stock" ? 1 : 100)
                            : k === "price"
                              ? ""
                              : 0
                        }
                      />
                    </label>
                  ))}
                </div>
                <label>
                  Image (optional)
                  <input
                    type="file"
                    name="image"
                    accept="image/png,image/jpeg,image/webp"
                  />
                </label>
                {p?.image && (
                  <label className="flex-row">
                    <input type="checkbox" name="remove" />
                    Remove photo
                  </label>
                )}
              </>
            )}
            <Alert message={err} />
            <Button type="submit" primary disabled={busy}>
              {busy
                ? "Saving…"
                : mode === "Delete product"
                  ? "Confirm delete"
                  : mode === "Import CSV"
                    ? "Import products"
                    : "Save product"}
            </Button>
          </form>
        </Modal>
      )}
    </>
  );
}
