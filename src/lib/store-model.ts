import type { Data } from "@/types";

export const createEmptyData = (): Data => ({
  products: [],
  entries: [],
  prices: [],
  audits: [],
});

export const empty = createEmptyData();
export type Fields<T extends keyof Data> = Partial<
  Omit<Data[T][number], "id" | "created_at" | "workspace_id">
>;
