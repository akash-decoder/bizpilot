create table public.workspaces(
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users on delete cascade,
 name text not null check(length(trim(name)) between 1 and 100),
 domain text not null default '' check(length(domain)<=253),
 currency text not null check(currency in ('USD','MYR','BDT','EUR','GBP','SGD','INR','AUD','CAD')),
 country text not null default '',
 timezone text not null default 'UTC',
 created_at timestamptz not null default now()
);
create table public.members(
 workspace_id uuid references public.workspaces on delete cascade,
 user_id uuid references auth.users on delete cascade,
 primary key(workspace_id,user_id)
);
create table public.products(
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces on delete cascade,
 name text not null check(length(trim(name)) between 1 and 120),
 sku text not null check(length(trim(sku)) between 1 and 64 and sku=upper(trim(sku))),
 category text not null default '' check(length(category)<=80),
 price integer not null check(price>=0),
 cost integer not null check(cost>=0),
 stock integer not null check(stock>=0),
 image text not null default '' check(image='' or (length(image)<100000 and image like 'data:image/jpeg;base64,%')),
 created_at timestamptz not null default now(),
 unique(workspace_id,sku),unique(workspace_id,id)
);
create table public.entries(
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces on delete cascade,
 kind text not null check(kind in ('sale','expense','pending')),
 label text not null check(length(trim(label)) between 1 and 120),
 amount bigint not null check(amount between 0 and 9000000000000),
 quantity integer not null check(quantity between 1 and 100000),
 product_id uuid,
 product_name text not null default '',
 created_at timestamptz not null default now(),
 foreign key(workspace_id,product_id) references public.products(workspace_id,id) on delete set null (product_id)
);
create table public.prices(
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces on delete cascade,
 product_id uuid not null,
 rival text not null check(length(trim(rival)) between 1 and 100),
 price integer not null check(price>=0),
 created_at timestamptz not null default now(),
 foreign key(workspace_id,product_id) references public.products(workspace_id,id) on delete cascade
);
create table public.audits(
 id uuid primary key default gen_random_uuid(),
 workspace_id uuid not null references public.workspaces on delete cascade,
 domain text not null,
 checks jsonb not null check(jsonb_typeof(checks)='array'),
 created_at timestamptz not null default now()
);
create schema if not exists private;
grant usage on schema private to authenticated;
create function private.can_access(w uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.workspaces where id=w and owner_id=auth.uid())
 or exists(select from public.members where workspace_id=w and user_id=auth.uid())
$$;
revoke all on function private.can_access(uuid) from public;
grant execute on function private.can_access(uuid) to authenticated;
alter table public.workspaces enable row level security;
alter table public.members enable row level security;
create policy owns on public.workspaces for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create policy shared on public.workspaces for select to authenticated using(private.can_access(id));
create policy manage on public.members for all to authenticated using(exists(select from public.workspaces where id=workspace_id and owner_id=auth.uid()));
revoke all on public.workspaces,public.members from anon,authenticated;
grant select,insert on public.workspaces to authenticated;
grant update(name,domain,country,timezone) on public.workspaces to authenticated;
grant select,insert,delete on public.members to authenticated;
do $$
declare t text;
begin
 foreach t in array array['products','entries','prices','audits'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated',t);
 execute format('grant select,insert on public.%I to authenticated',t);
 execute format('create policy within_workspace on public.%I for all to authenticated using(private.can_access(workspace_id)) with check(private.can_access(workspace_id))',t);
 execute format('create index on public.%I(workspace_id,created_at desc)',t);
 end loop;
end $$;
grant update(name,sku,category,price,cost,stock,image),delete on public.products to authenticated;
grant delete on public.prices to authenticated;
grant update(kind) on public.entries to authenticated;

-- Reserve stock and calculate totals atomically at the current catalog price.
create function private.record_order() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' then
   if old.kind<>'pending' or new.kind<>'sale' then raise exception 'Invalid order transition'; end if;
   new.created_at=now();
 elsif new.kind='expense' then
   new.product_id=null; new.product_name=''; new.quantity=1;
 else
   update public.products set stock=stock-new.quantity
   where workspace_id=new.workspace_id and id=new.product_id and stock>=new.quantity
   returning name,price::bigint*new.quantity into new.product_name,new.amount;
   if not found then raise exception 'Insufficient stock or unavailable product'; end if;
 end if;
 return new;
end $$;
create trigger record_order before insert or update of kind on public.entries for each row execute function private.record_order();
