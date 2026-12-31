import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const [a, b] = [crypto.randomUUID(), crypto.randomUUID()];
await db.exec(`create role authenticated; create role anon; create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
insert into auth.users values ('${a}'),('${b}');`);
const setup = readFileSync("database/setup.sql", "utf8");
await db.exec(setup);
await db.exec(setup);
const as = (id) => db.exec(`set role authenticated; set test.uid='${id}'`);
const read = async () =>
  (await db.query("select spark_read() as doc")).rows[0].doc;
const save = async (rev, items) =>
  (
    await db.query("select spark_save($1,$2) as rev", [
      rev,
      JSON.stringify(items),
    ])
  ).rows[0].rev;
const items = [
  {
    id: "legacy",
    title: "Test",
    space: "Work",
    stage: "Ready",
    prd: "# Example",
    attachments: [{ name: "test.txt", data: "data:text/plain;base64,SGk=" }],
  },
];
await db.exec("set role anon");
await assert.rejects(read, /permission denied/);
await assert.rejects(save(null, []), /permission denied/);
await as(a);
await assert.rejects(
  db.query("select * from spark_private.workspaces"),
  /permission denied/,
);
const rev = await save(null, items);
await assert.rejects(save(null, []), /spark_conflict/);
await as(b);
assert.deepEqual(await read(), { revision: null, ideas: [] });
await assert.rejects(save(rev, []), /spark_conflict/);
await save(null, []);
await as(a);
assert.deepEqual(await read(), { revision: rev, ideas: items });
await assert.rejects(save(rev, [...items, ...items]), /Invalid ideas/);
const next = await save(rev, []);
await assert.rejects(save(rev, items), /spark_conflict/);
assert.deepEqual(await read(), { revision: next, ideas: [] });
await db.close();
console.log(
  "PASS: anonymous denial, account isolation, atomic restores and stale writes",
);
