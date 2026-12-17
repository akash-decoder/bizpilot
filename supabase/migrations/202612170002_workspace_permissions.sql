-- Keep record keys, actor IDs and timestamps under database control.
revoke insert on public.workspaces,public.products,public.entries,public.prices,public.audits from authenticated;
grant insert(name,domain,currency,country,timezone) on public.workspaces to authenticated;
grant insert(workspace_id,name,sku,category,price,cost,stock,image) on public.products to authenticated;
grant insert(workspace_id,kind,label,amount,quantity,product_id) on public.entries to authenticated;
grant insert(workspace_id,product_id,rival,price) on public.prices to authenticated;
grant insert(workspace_id,domain,checks) on public.audits to authenticated;
drop policy within_workspace on public.audits;
create policy read_reports on public.audits for select to authenticated
 using(private.can_access(workspace_id));
create policy write_reports on public.audits for insert to authenticated
 with check(exists(select from public.workspaces w
  where w.id=workspace_id and w.owner_id=(select auth.uid()) and w.domain=audits.domain and w.domain<>''));
drop policy owns on public.workspaces;
create policy create_store on public.workspaces for insert to authenticated
 with check(owner_id=(select auth.uid()));
create policy edit_store on public.workspaces for update to authenticated
 using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
alter policy manage on public.members using(
 exists(select from public.workspaces where id=workspace_id and owner_id=(select auth.uid())));
create index workspace_owner on public.workspaces(owner_id);
create index membership_user on public.members(user_id);
create index price_product on public.prices(workspace_id,product_id);
create index entry_product on public.entries(workspace_id,product_id);
alter table public.workspaces add constraint valid_zone check(timezone in ('UTC','GMT') or timezone ~ '^[A-Za-z0-9_+-]+(/[A-Za-z0-9_+-]+){1,2}$');
-- RETURNING needs to see the new row before stable functions see the insert.
alter policy shared on public.workspaces using(owner_id=(select auth.uid()) or private.can_access(id));
