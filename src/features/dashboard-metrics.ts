import type { Entry, Product } from "@/types";
export function metrics(
  entries: Entry[],
  products: Product[],
  timeZone: string,
  months: number,
  now = new Date(),
) {
  const format = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone,
  });
  const monthOf = (date: Date) => {
    const parts = format.formatToParts(date);
    return (
      parts.find((p) => p.type === "year")!.value +
      "-" +
      parts.find((p) => p.type === "month")!.value
    );
  };
  const today = monthOf(now),
    [year, month] = today.split("-").map(Number);
  const totals = new Map<string, number>(),
    lifetime = new Map<string, number>(),
    buyers = new Map<string, number>();
  const catalog = new Map(products.map((p) => [p.id, p]));
  const groups = new Map<
    string,
    {
      id: string;
      p: Product | undefined;
      name: string;
      sku?: string;
      count: number;
      amount: number;
    }
  >();
  let expenses = 0,
    orders = 0,
    outstanding = 0;
  for (const e of entries) {
    if (e.kind === "pending") {
      outstanding++;
      continue;
    }
    const period = monthOf(new Date(e.created_at)),
      amount = Number(e.amount);
    if (e.kind === "expense") {
      if (period === today) expenses += amount;
      continue;
    }
    totals.set(period, (totals.get(period) ?? 0) + amount);
    lifetime.set(e.label, (lifetime.get(e.label) ?? 0) + 1);
    if (period !== today) continue;
    orders++;
    buyers.set(e.label, (buyers.get(e.label) ?? 0) + 1);
    const id = e.product_id ?? e.original_product_id ?? e.id;
    const row = groups.get(id) ?? {
      id,
      p: catalog.get(id),
      name: e.product_name,
      sku: e.product_sku,
      count: 0,
      amount: 0,
    };
    row.count += e.quantity;
    row.amount += amount;
    groups.set(id, row);
  }
  let first = 0,
    repeat = 0;
  for (const [buyer, count] of buyers) {
    const total = lifetime.get(buyer)!;
    if (total === count) first++;
    if (total > 1) repeat++;
  }
  const label = new Intl.DateTimeFormat("en", {
    month: "short",
    timeZone: "UTC",
  });
  const series = Array.from({ length: months }, (_, i) => {
    const date = new Date(Date.UTC(year, month - months + i, 1));
    return {
      label: label.format(date),
      value: totals.get(date.toISOString().slice(0, 7)) ?? 0,
    };
  });
  return {
    format,
    year,
    series,
    first,
    repeat,
    revenue: totals.get(today) ?? 0,
    orders,
    outstanding,
    expenses,
    top: [...groups.values()].sort((a, b) => b.count - a.count).slice(0, 5),
  };
}
