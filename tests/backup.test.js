const test = require("node:test");
const assert = require("node:assert/strict");
const parse = (input) =>
  require("../dist/backup.js")(input, ["Work"], ["Ready"]);
const idea = {
  id: "legacy-1",
  title: "Demo",
  space: "Work",
  stage: "Ready",
  prd: "# Draft",
  attachments: [{ name: "demo.txt", data: "data:text/plain;base64,SGk=" }],
};
test("v1 and bare array restore legacy records with attachments", () => {
  const restored = parse([idea]);
  assert.deepEqual(restored, parse({ version: 1, ideas: [idea] }));
  assert.equal(restored[0].prd, idea.prd);
  assert.deepEqual(restored[0].attachments, idea.attachments);
  assert.deepEqual(parse([]), []);
});
test("reject invalid batches before merging", () => {
  for (const input of [
    { version: 2, ideas: [idea] },
    [idea, idea],
    ...[
      { title: " " },
      { id: "" },
      { stage: "Other" },
      { space: "Other" },
      { notes: 5 },
      { priority: "Urgent" },
      { star: "false" },
      { attachments: [{ name: "a", data: "data:;base64,!" }] },
      {
        attachments: [
          { name: "a", data: "data:;base64," + "A".repeat(1398104) },
        ],
      },
    ].map((p) => [idea, { ...idea, id: "second", ...p }]),
  ])
    assert.throws(() => parse(input));
});
