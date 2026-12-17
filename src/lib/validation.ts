import { z } from "zod";
export const moneyField = z
  .string()
  .trim()
  .transform((v) => (v.startsWith(".") ? "0" + v : v))
  .pipe(z.string().regex(/^\d{1,8}(\.\d{1,2})?$/))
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
