import type { Product } from "@/types";
export function stock(p: Product) {
  return p.stock === 0
    ? "Out of Stock"
    : p.stock < 10
      ? "Low Stock"
      : "In Stock";
}
