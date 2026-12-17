export type Row = { id: string; created_at: string; workspace_id: string };
export type Workspace = {
  id: string;
  name: string;
  owner_id: string;
  domain: string;
  currency: string;
  country: string;
  timezone: string;
};
export type Product = Row & {
  name: string;
  sku: string;
  price: number;
  cost: number;
  stock: number;
  category: string;
  image: string;
};
export type Entry = Row & {
  kind: "sale" | "expense" | "pending";
  amount: number;
  label: string;
  quantity: number;
  product_id: string | null;
  product_name: string;
  original_product_id?: string;
  product_sku?: string;
};
export type Price = Row & { product_id: string; rival: string; price: number };
export type Check = { title: string; passed: boolean; detail: string };
export type Audit = Row & { domain: string; checks: Check[] };
export type Data = {
  products: Product[];
  prices: Price[];
  entries: Entry[];
  audits: Audit[];
};
