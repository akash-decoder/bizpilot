import type { Data, Entry, Workspace } from "@/types";
import { local, save } from "./storage";
import { empty, type Fields } from "@/lib/store-model";

export const list = () => local<Workspace[]>("stores", []);
export const loadWorkspace = (id: string) => local(id, empty);

export function saveWorkspace(
  fields: Partial<Workspace>,
  id?: string,
): Workspace {
  const all = list(),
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
export async function writeRecords<T extends keyof Data>(
  w: string,
  table: T,
  fields: Fields<T> | Fields<T>[] | null,
  items: Fields<T>[],
  id?: string,
) {
  const d = await Promise.resolve(loadWorkspace(w));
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
