import { write } from "@/lib/store";
import { cloud } from "@/lib/supabase/client";
import type { Product } from "@/types";
import { productSchema } from "@/lib/validation";
import { importProducts } from "./csv";
export type ProductMode =
  "Delete product" | "Import CSV" | "Add Product" | "Edit product";
async function photo(file: File) {
  if (
    file.size > 5000000 ||
    !["image/jpeg", "image/webp", "image/png"].includes(file.type)
  )
    throw Error("Choose PNG, JPEG or WebP up to 5 MB.");
  const img = await createImageBitmap(file).catch(() => {
      throw Error(
        "Unable to read the image. Choose a valid PNG, JPEG or WebP.",
      );
    }),
    c = document.createElement("canvas");
  c.width = c.height = 240;
  const side = Math.min(img.width, img.height);
  try {
    const context = c.getContext("2d");
    if (!context) throw Error("Your browser could not resize this photo.");
    context.drawImage(
      img,
      (img.width - side) / 2,
      (img.height - side) / 2,
      side,
      side,
      0,
      0,
      240,
      240,
    );
  } finally {
    img.close();
  }
  return c.toDataURL("image/jpeg", 0.75);
}
export async function saveProduct(
  workspaceId: string,
  mode: ProductMode,
  f: FormData,
  p?: Product,
) {
  if (mode === "Delete product") {
    if (!p) throw Error("Select a product first.");
    if (cloud && !("expected_stock" in p))
      throw Error(
        "Deletion paused until the sales history upgrade is installed. Refresh after the upgrade.",
      );
    await write(workspaceId, "products", null, p.id);
  } else if (mode === "Import CSV") {
    const file = f.get("csv") as File;
    const items = await importProducts(file);
    await write(workspaceId, "products", items);
  } else {
    const parsed = productSchema.safeParse(Object.fromEntries(f));
    if (!parsed.success)
      throw Error(
        "Check " + String(parsed.error.issues[0].path[0]) + " and try again.",
      );
    const file = f.get("image") as File;
    const values = {
      ...parsed.data,
      image: file.size
        ? await photo(file)
        : f.has("remove")
          ? ""
          : p?.image || "",
    };
    if (p) {
      const patch = Object.fromEntries(
        Object.entries(values).filter(([k, v]) => p[k as keyof Product] !== v),
      );
      if (Object.keys(patch).length)
        await write(
          workspaceId,
          "products",
          patch,
          p.id,
          "stock" in patch ? p.stock : undefined,
          "expected_stock" in p,
        );
    } else await write(workspaceId, "products", values);
  }
}
