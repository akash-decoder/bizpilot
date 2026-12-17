import { Suspense } from "react";
import Products from "@/features/Products";
export default function Page() {
  return (
    <Suspense fallback={<p>Loading products…</p>}>
      <Products />
    </Suspense>
  );
}
