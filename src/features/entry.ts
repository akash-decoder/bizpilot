import { moneyField } from "@/lib/validation";
import type { Entry } from "@/types";

export function parseEntry(
  form: FormData,
  expense: boolean,
): Pick<Entry, "kind" | "label" | "amount" | "product_id" | "quantity"> {
  const label = String(form.get("label") ?? "").trim();
  if (!label || label.length > 120)
    throw Error("Enter a label with up to 120 characters.");
  if (expense) {
    const amount = moneyField.safeParse(form.get("amount"));
    if (!amount.success || amount.data < 1)
      throw Error("Enter an amount of at least 0.01 with up to two decimals.");
    return {
      kind: "expense",
      label,
      amount: amount.data,
      product_id: null,
      quantity: 1,
    };
  }
  const quantity = Number(form.get("qty"));
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000)
    throw Error("Enter a whole quantity between 1 and 100,000.");
  const product_id = String(form.get("product") ?? "").trim();
  if (!product_id) throw Error("Select a product.");
  return {
    kind: form.has("pending") ? "pending" : "sale",
    label,
    product_id,
    quantity,
    amount: 0,
  };
}
