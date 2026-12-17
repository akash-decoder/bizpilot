import type { SupabaseClient } from "@supabase/supabase-js";
import type { Data, Workspace } from "@/types";
import { empty, type Fields } from "@/lib/store-model";
export async function list(client: SupabaseClient): Promise<Workspace[]> {
  const { data, error } = await client
    .from("workspaces")
    .select()
    .order("created_at");
  if (error) throw Error(error.message);
  return data;
}
export async function saveWorkspace(
  client: SupabaseClient,
  fields: Partial<Workspace>,
  id?: string,
): Promise<Workspace> {
  const q = client.from("workspaces");
  const { data, error } = await (
    id ? q.update(fields).eq("id", id) : q.insert(fields)
  )
    .select()
    .single();
  if (error) throw Error(error.message);
  return data;
}
export async function loadWorkspace(
  client: SupabaseClient,
  w: string,
): Promise<Data> {
  const pairs = await Promise.all(
    Object.keys(empty).map(async (table) => {
      const rows = [];
      for (;;) {
        const { data, error } = await client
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
export async function writeRecords<T extends keyof Data>(
  client: SupabaseClient,
  w: string,
  table: T,
  items: Fields<T>[],
  updating: boolean,
  id?: string,
) {
  const q = client.from(table);
  const res = id
    ? await (
        updating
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
