import { Icon } from "@/components/UI";
import { stock } from "@/lib/validation";
import type { Product } from "@/types";

export function Picture({ p }: { p?: Product }) {
  return p?.image ? (
    <img
      src={p.image}
      alt=""
      className="skeuo-photo-frame w-11 h-11 rounded-md"
    />
  ) : (
    <span className="skeuo-icon-socket rounded-md grid place-items-center w-11 h-11 shrink-0">
      <Icon name="inventory_2" />
    </span>
  );
}
export function Status({ p }: { p: Product }) {
  return (
    <span
      className={
        "skeuo-badge rounded-full px-2 py-1 text-label-sm whitespace-nowrap " +
        (!p.stock
          ? "bg-light-error-container text-light-error"
          : p.stock < 10
            ? "bg-warning-container text-warning"
            : "bg-success-container text-success")
      }
    >
      {stock(p)}
    </span>
  );
}
