import type { Data } from "@/types";

export const empty: Data = {
  products: [],
  entries: [],
  prices: [],
  audits: [],
};
export type Fields<T extends keyof Data> = Partial<
  Omit<Data[T][number], "id" | "created_at" | "workspace_id">
>;
