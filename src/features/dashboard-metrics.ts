import type { Entry, Product } from "@/types";

export function dashboardMetrics(
  entries: Entry[],
  products: Product[],
  timeZone: string,
  months: 6 | 12,
  now = new Date(),
) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone,
  });
  const monthKey = (date: Date) => {
    const parts = formatter.formatToParts(date);
    return (
      parts.find((part) => part.type === "year")!.value +
      "-" +
      parts.find((part) => part.type === "month")!.value
    );
  };
  const today = monthKey(now);
  const [year, month] = today.split("-").map(Number);
  const monthlyTotals = new Map<string, number>();
  const buyerTotals = new Map<string, { sales: number; previous: boolean }>();
  const currentBuyers = new Set<string>();
  let expenses = 0;
  const pending: Entry[] = [],
    recent: Entry[] = [];
  const topProducts = new Map<
    string,
    {
      id: string;
      name: string;
      count: number;
      amount: number;
      p: Product | undefined;
    }
  >();
  const productsById = new Map(
    products.map((product) => [product.id, product]),
  );

  for (const entry of entries) {
    if (entry.kind === "pending") pending.push(entry);
    if (
      entry.kind === "expense" &&
      monthKey(new Date(entry.created_at)) === today
    )
      expenses += Number(entry.amount);
    if (entry.kind !== "sale") continue;
    const key = monthKey(new Date(entry.created_at));
    const amount = Number(entry.amount);
    monthlyTotals.set(key, (monthlyTotals.get(key) ?? 0) + amount);
    const buyer = buyerTotals.get(entry.label) ?? { sales: 0, previous: false };
    buyer.sales++;
    buyer.previous ||= key !== today;
    buyerTotals.set(entry.label, buyer);
    if (key !== today) continue;
    recent.push(entry);
    currentBuyers.add(entry.label);

    const id = entry.product_id || entry.product_name;
    const top = topProducts.get(id) ?? {
      id,
      name: entry.product_name,
      count: 0,
      amount: 0,
      p: productsById.get(id),
    };
    top.count += entry.quantity;
    top.amount += amount;
    topProducts.set(id, top);
  }

  const series = Array.from({ length: months }, (_, i) => {
    const date = new Date(Date.UTC(year, month - months + i, 1));
    return {
      label: date.toLocaleDateString("en", { month: "short", timeZone: "UTC" }),
      value: monthlyTotals.get(date.toISOString().slice(0, 7)) ?? 0,
    };
  });
  const max = Math.max(100, ...series.map((item) => item.value));
  const points = series.map((item, i) => [
    (i * 500) / (months - 1),
    160 - (item.value * 150) / max,
  ]);

  return {
    year,
    expenses,
    pending,
    recent,
    series,
    max,
    points,
    revenue: monthlyTotals.get(today) ?? 0,
    last: series.at(-2)!.value,
    repeat: [...currentBuyers].filter(
      (label) => buyerTotals.get(label)!.sales > 1,
    ).length,
    first: [...currentBuyers].filter(
      (label) => !buyerTotals.get(label)!.previous,
    ).length,
    top: [...topProducts.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
  };
}
