import type { Price, Product } from "@/types";

// Both adapters return newest observations first. Keep just two per pair.
export function comparePrices(products: Product[], prices: Price[]) {
  const catalog = new Map(products.map((p) => [p.id, p]));
  const recent = new Map<string, Price[]>();
  const key = (id: string, rival: string) => JSON.stringify([id, rival]);
  for (const p of prices) {
    const pair = key(p.product_id, p.rival);
    const history = recent.get(pair);
    if (!history) recent.set(pair, [p]);
    else if (history.length === 1) history.push(p);
  }
  const latest = [...recent.values()];
  const product = (p: Price) => catalog.get(p.product_id);
  const drops = latest.filter(([a, b]) => b && a.price < b.price);
  const alerts = latest.filter(([a]) => a.price < (product(a)?.price ?? 0));
  const ids = new Set([...drops, ...alerts].map(([a]) => a.id));
  const deals = latest.map(([p]) => p).filter((p) => ids.has(p.id));
  return {
    product,
    drops,
    alerts,
    deals,
    rivals: [...new Set(prices.map((p) => p.rival))],
    priceFor: (id: string, rival: string) =>
      recent.get(key(id, rival))?.[0].price,
  };
}
