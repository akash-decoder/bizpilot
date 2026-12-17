import { createClient } from "@supabase/supabase-js";
import type { Data, Workspace, Entry, Product } from "@/types";
import { z } from "zod";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
  key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
// Capture the recovery marker before the Auth client consumes the URL fragment.
let resetRequested =
  typeof window !== "undefined" &&
  new URLSearchParams(location.hash.slice(1)).get("type") === "recovery";
export function consumeRecoveryRequest() {
  const pending = resetRequested;
  resetRequested = false;
  return pending;
}
export const cloud = url && key ? createClient(url, key) : null;
export const empty: Data = {
  products: [],
  entries: [],
  prices: [],
  audits: [],
};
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
export function local<T>(k: string, d: T): T {
  return JSON.parse(localStorage.getItem("bp:" + k) ?? "null") ?? d;
}
export function save(k: string, d: unknown) {
  localStorage.setItem("bp:" + k, JSON.stringify(d));
}
export async function stores(): Promise<Workspace[]> {
  if (!cloud) return local("stores", []);
  const { data, error } = await cloud
    .from("workspaces")
    .select()
    .order("created_at");
  if (error) throw Error(error.message);
  return data;
}
export async function workspace(
  fields: Partial<Workspace>,
  id?: string,
): Promise<Workspace> {
  if (!cloud) {
    const all = await stores(),
      w = {
        ...(all.find((x) => x.id === id) ?? {
          id: crypto.randomUUID(),
          owner_id: "demo",
        }),
        ...fields,
      } as Workspace;
    save("stores", [w, ...all.filter((x) => x.id !== id)]);
    return w;
  }
  const q = cloud.from("workspaces");
  const { data, error } = await (
    id ? q.update(fields).eq("id", id) : q.insert(fields)
  )
    .select()
    .single();
  if (error) throw Error(error.message);
  return data;
}
export async function read(w: string): Promise<Data> {
  if (!cloud) return local(w, empty);
  const pairs = await Promise.all(
    Object.keys(empty).map(async (table) => {
      const rows = [];
      for (;;) {
        const { data, error } = await cloud
          .from(table)
          .select()
          .eq("workspace_id", w)
          .order("created_at", { ascending: false })
          .order("id")
          .range(rows.length, rows.length + 199);
        if (error) throw Error(error.message);
        rows.push(...data);
        if (data.length < 200) break;
      }
      return [table, rows];
    }),
  );
  return Object.fromEntries(pairs);
}
type Fields<T extends keyof Data> = Partial<
  Omit<Data[T][number], "id" | "created_at" | "workspace_id">
>;
export async function write<T extends keyof Data>(
  w: string,
  table: T,
  fields: Fields<T> | Fields<T>[] | null,
  id?: string,
) {
  const items: Fields<T>[] = fields
    ? Array.isArray(fields)
      ? fields
      : [fields]
    : [];
  if (!id && !fields) throw Error("Missing record");
  if (cloud) {
    const q = cloud.from(table);
    const res = id
      ? await (
          fields
            ? q.update(Object.fromEntries(Object.entries(items[0])))
            : q.delete()
        )
          .eq("workspace_id", w)
          .eq("id", id)
          .select("id")
          .single()
      : await q.insert(items.map((f) => ({ ...f, workspace_id: w })));
    if (res.error)
      throw Error(
        res.error.code === "23505"
          ? "A product already uses that SKU."
          : res.error.message,
      );
    return;
  }
  const d = await read(w);
  if (id && !fields) {
    if (table === "products") {
      d.products = d.products.filter((p) => p.id !== id);
      d.prices = d.prices.filter((p) => p.product_id !== id);
      d.entries.forEach((e) => {
        if (e.product_id === id) e.product_id = null;
      });
    } else d.prices = d.prices.filter((p) => p.id !== id);
  } else if (id) {
    const r = d[table].find((x) => x.id === id);
    if (!r) throw Error("Record no longer exists");
    Object.assign(
      r,
      fields,
      table === "entries" ? { created_at: new Date().toISOString() } : {},
    );
  } else {
    for (const f of items) {
      const r = {
        ...f,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        workspace_id: w,
      };
      if (table === "entries") {
        const e = r as unknown as Entry;
        if (e.kind !== "expense") {
          const p = d.products.find((p) => p.id === e.product_id);
          if (!p || p.stock < e.quantity) throw Error("Insufficient stock");
          p.stock -= e.quantity;
          e.amount = p.price * e.quantity;
          e.product_name = p.name;
        }
      }
      (d[table] as unknown[]).unshift(r);
    }
  }
  if (new Set(d.products.map((p) => p.sku)).size !== d.products.length)
    throw Error("A product already uses that SKU.");
  save(w, d);
}
