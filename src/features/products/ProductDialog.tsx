import { useState } from "react";
import { Button, Alert, Modal, errorText } from "@/components/UI";
import { useStore } from "@/features/workspace/context";
import type { Product } from "@/types";
import { type ProductMode, saveProduct } from "./save";
type Props = {
  mode: ProductMode;
  product?: Product;
  close: () => void;
  onSaved: () => void;
};
export function ProductDialog({ mode, product: p, close, onSaved }: Props) {
  const { w, refresh } = useStore();
  const [err, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await saveProduct(w.id, mode, new FormData(event.currentTarget), p);
      await refresh();
      onSaved();
    } catch (error) {
      setError(errorText(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={mode}
      close={() => {
        if (!busy) close();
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
              Use columns name, sku, category, price, cost, stock. Prices are in{" "}
              {w.currency}. Duplicate SKUs cancel the entire import.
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
  );
}
