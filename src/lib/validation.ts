import { z } from "zod";
import type { Product } from "@/types";
export const moneyField = z
  .string()
  .trim()
  .regex(/^\d{1,8}(\.\d{1,2})?$/)
  .transform((v) => Math.round(Number(v) * 100))
  .pipe(z.number().max(2147483647));
export const productSchema = z.object({
  name: z.string().trim().min(1).max(120),
  sku: z.string().trim().toUpperCase().min(1).max(64),
  category: z.string().trim().max(80).default(""),
  price: moneyField,
  cost: moneyField,
  stock: z
    .string()
    .trim()
    .regex(/^\d{1,9}$/)
    .transform(Number),
});
export function stock(p: Product) {
  return p.stock === 0
    ? "Out of Stock"
    : p.stock < 10
      ? "Low Stock"
      : "In Stock";
}
