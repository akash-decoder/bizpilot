import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
test("workspace isolation, role boundaries, atomic sale and history", async () => {
  const db = new PGlite();
  const a = crypto.randomUUID(),
    b = crypto.randomUUID();
  await db.exec(
    `create role authenticated; create role anon;create schema auth;create table auth.users(id uuid primary key); insert into auth.users values ('${a}'),('${b}'); create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$; grant usage on schema auth to authenticated;`,
  );
  for (const file of readdirSync("supabase/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort()) {
    await db.exec(readFileSync("supabase/migrations/" + file, "utf8"));
  }
  const row = async (sql) => (await db.query(sql)).rows[0];
  await db.exec(`set role authenticated; set test.uid='${a}'`);
  const { id: w } = await row(
    "insert into workspaces(name,currency) values('Test','MYR') returning id",
  );
  await row("update workspaces set domain='example.org' returning *");
  const report = `insert into audits(workspace_id,domain,checks) values('${w}','example.org','[]')`;
  await row(report);
  await assert.rejects(row("update workspaces set currency='USD'"));
  await assert.rejects(
    row(
      `insert into workspaces(owner_id,name,currency) values('${b}','Other','USD')`,
    ),
  );
  const product = `insert into products(workspace_id,name,sku,price,cost,stock) values('${w}','Tea','A',100,75,3) returning id`;
  const { id: p } = await row(product);
  await db.exec(`set test.uid='${b}'`);
  assert.equal(await row("select * from products"), undefined);
  await assert.rejects(row(product), /row-level security/);
  await assert.rejects(row(`insert into members values('${w}','${b}')`));
  await db.exec(
    `set test.uid='${a}';insert into members values('${w}','${b}');set test.uid='${b}'`,
  );
  assert.equal((await row("select domain from audits")).domain, "example.org");
  await assert.rejects(row(report), /row-level security/);
  assert.equal(
    await row("update workspaces set name='Override' returning *"),
    undefined,
  );
  const sale = `insert into entries(workspace_id,kind,label,quantity,product_id) values('${w}','pending','guest',2,'${p}') returning amount`;
  assert.equal((await row(sale)).amount, 200);
  await assert.rejects(row(sale), /Insufficient/);
  assert.equal((await row("select stock from products")).stock, 1);
  await assert.rejects(
    row("update products set stock=3,price=200"),
    /Stock changed/,
  );
  await assert.rejects(
    row("update products set stock=4,expected_stock=3"),
    /Stock changed/,
  );
  assert.equal(
    (await row("update products set price=200 returning stock")).stock,
    1,
  );
  assert.equal(
    (await row("update products set stock=2,expected_stock=1 returning stock"))
      .stock,
    2,
  );
  assert.equal(
    (await row("select expected_stock from products")).expected_stock,
    null,
  );
  await db.exec("update entries set kind='sale';delete from products");
  assert.equal(
    (await row("select product_name from entries")).product_name,
    "Tea",
  );
  const saved = await row("select * from entries");
  assert.equal(saved.original_product_id, p);
  assert.equal(saved.product_sku, "A");
  assert.equal(saved.product_id, null);
  await db.close();
});
