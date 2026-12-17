alter table public.products add column expected_stock integer;
grant update(expected_stock) on public.products to authenticated;
create function private.check_stock_edit() returns trigger language plpgsql set search_path='' as $$
begin
  -- Order reservations are already conditional, atomic updates in record_order.
  if pg_trigger_depth()=1 and current_user='authenticated' and new.stock<>old.stock
     and new.expected_stock is distinct from old.stock then
    raise exception 'Stock changed. Refresh and review the latest quantity.';
  end if;
  new.expected_stock=null;
  return new;
end $$;
create trigger guard_stock before update of stock,expected_stock on public.products
for each row execute function private.check_stock_edit();

alter table public.entries add column original_product_id uuid, add column product_sku text;
create function private.remember_product() returns trigger language plpgsql set search_path='' as $$
begin
  if new.kind<>'expense' then
    new.original_product_id=new.product_id;
    select sku into new.product_sku from public.products
      where id=new.product_id and workspace_id=new.workspace_id;
  end if;
  return new;
end $$;
create trigger snapshot_product before insert on public.entries
for each row execute function private.remember_product();
update public.entries e set original_product_id=e.product_id,product_sku=p.sku
from public.products p where e.product_id=p.id and e.workspace_id=p.workspace_id;
notify pgrst,'reload schema';
