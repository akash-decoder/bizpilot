"use client";
import { useSearchParams } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import { useStore } from "@/features/workspace/context";
import { Picture, Status } from "@/components/ProductDisplay";
import { Button, Metric } from "@/components/UI";
import { download } from "@/lib/download-csv";
import { stock } from "@/lib/stock";
import type { Product } from "@/types";
import { ProductDialog } from "./products/ProductDialog";
import type { ProductMode } from "./products/save";
import { exportProducts } from "./products/csv";
export default function Products() {
  const {
    data: { products: list },
    money,
  } = useStore();
  const [q, setQuery] = useState(""),
    [cat, setCategory] = useState(""),
    [status, setStatus] = useState(""),
    [sort, setSort] = useState("Newest"),
    [page, setPage] = useState(0),
    [dialog, setDialog] = useState<{
      mode: ProductMode;
      product?: Product;
    } | null>(null),
    [selection, setSelection] = useState<string[]>([]);
  const params = useSearchParams();
  useEffect(() => {
    setQuery(params.get("q") || "");
    setCategory("");
    setStatus("");
    setPage(0);
    setSelection([]);
  }, [params]);
  function open(mode: ProductMode, product?: Product) {
    setDialog({ mode, product });
  }
  const rows = useMemo(
    () =>
      list
        .filter(
          (p) =>
            (!cat || p.category === cat) &&
            (!status || stock(p) === status) &&
            (p.name + " " + p.sku)
              .toLowerCase()
              .includes(q.toLowerCase().trim()),
        )
        .sort((a, b) =>
          sort === "Newest"
            ? 0
            : sort === "Price high to low"
              ? b.price - a.price
              : a.stock - b.stock,
        ),
    [list, cat, status, q, sort],
  );
  const n = Math.min(page, Math.max(0, Math.ceil(rows.length / 8) - 1)),
    visible = rows.slice(n * 8, n * 8 + 8);
  const output = selection.length
    ? list.filter((x) => selection.includes(x.id))
    : rows;
  function onSaved() {
    setDialog(null);
    setSelection([]);
    setPage(0);
    setQuery("");
    setStatus("");
    setCategory("");
    setSort("Newest");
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
          onClick={() => download(exportProducts(output), "products")}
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
        <div
          className="grid grid-cols-2 md:flex gap-2"
          onChange={() => setPage(0)}
        >
          <input
            className="col-span-2 flex-1"
            type="search"
            aria-label="Search products"
            placeholder="Search products or SKU"
            value={q}
            onChange={(e) => setQuery(e.target.value)}
          />
          {(
            [
              [
                cat,
                setCategory,
                "All Categories",
                ...new Set(list.map((r) => r.category).filter(Boolean)),
              ],
              [
                status,
                setStatus,
                "All Status",
                "In Stock",
                "Low Stock",
                "Out of Stock",
              ],
              [
                sort,
                setSort,
                "Newest",
                "Price high to low",
                "Stock low to high",
              ],
            ] as const
          ).map(([v, set, ...opts], i) => (
            <select
              key={i}
              aria-label={String(opts[0])}
              className={i === 2 ? "col-span-2" : ""}
              value={String(v)}
              onChange={(e) => set(e.target.value)}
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
                          setSelection(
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
                            setSelection(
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
                  onClick={() => setPage(n - 1)}
                />
                <Button
                  aria-label="Next"
                  disabled={(n + 1) * 8 >= rows.length}
                  icon="chevron_right"
                  onClick={() => setPage(n + 1)}
                />
              </div>
            </div>
          </>
        )}
      </section>
      {dialog && (
        <ProductDialog
          {...dialog}
          close={() => setDialog(null)}
          onSaved={onSaved}
        />
      )}
    </>
  );
}
