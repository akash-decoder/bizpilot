import type { Data, Workspace } from "@/types";
import { cloud } from "@/lib/supabase/client";
import * as hosted from "@/lib/supabase/data";
import * as demo from "@/lib/demo/data";
import type { Fields } from "@/lib/store-model";

export { empty } from "@/lib/store-model";

export async function stores(): Promise<Workspace[]> {
  return cloud ? hosted.list(cloud) : demo.list();
}

export async function workspace(
  fields: Partial<Workspace>,
  id?: string,
): Promise<Workspace> {
  return cloud
    ? hosted.saveWorkspace(cloud, fields, id)
    : demo.saveWorkspace(fields, id);
}

export async function read(id: string): Promise<Data> {
  return cloud ? hosted.loadWorkspace(cloud, id) : demo.loadWorkspace(id);
}

export async function write<T extends keyof Data>(
  w: string,
  table: T,
  fields: Fields<T> | Fields<T>[] | null,
  id?: string,
  expectedStock?: number,
  supportsStockGuard = false,
) {
  const items: Fields<T>[] = fields
    ? Array.isArray(fields)
      ? fields
      : [fields]
    : [];
  if (!id && !fields) throw Error("Missing record");
  return cloud
    ? hosted.writeRecords(
        cloud,
        w,
        table,
        items,
        fields !== null,
        id,
        expectedStock,
        supportsStockGuard,
      )
    : demo.writeRecords(w, table, fields, items, id, expectedStock);
}
