import Papa from "papaparse";
import { productSchema } from "@/lib/validation";
import type { Product } from "@/types";
function csvText(text: string) {
  return /^[=+@'\t\r-]/.test(text) ? "'" + text : text;
}
export function exportProducts(output: Product[]) {
  return output.map(({ name, sku, category, price, cost, stock }) => ({
    name: csvText(name),
    sku: csvText(sku),
    category: csvText(category),
    bizpilot_format: "v1",
    price: (price / 100).toFixed(2),
    cost: (cost / 100).toFixed(2),
    stock,
  }));
}
export async function importProducts(file: File) {
  if (file.size > 1000000) throw Error("CSV must be under 1 MB.");
  const parsed = Papa.parse<Record<string, string>>(await file.text(), {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim().toLowerCase(),
  });
  if (parsed.errors.length || !parsed.data.length || parsed.data.length > 500)
    throw Error("Use a valid CSV with 1 to 500 products.");
  return parsed.data.map((x, i) => {
    // Reverse one layer of spreadsheet escaping on our own exports only.
    const row = { ...x };
    if (row.bizpilot_format === "v1")
      for (const field of ["sku", "name", "category"]) {
        if (row[field]?.startsWith("'")) row[field] = row[field].slice(1);
      }
    const r = productSchema.safeParse(row);
    if (!r.success)
      throw Error(
        "Check row " + (i + 2) + " field " + String(r.error.issues[0].path[0]),
      );
    return { ...r.data, image: "" };
  });
}
