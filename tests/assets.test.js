const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { createHash } = require("node:crypto");

test("Pages loads the matching scripts and stylesheet after updates", () => {
  const html = readFileSync("dist/index.html", "utf8");
  for (const file of ["app.js", "backup.js", "seed.js", "style.css"]) {
    const version = createHash("sha256")
      .update(readFileSync("dist/" + file))
      .digest("hex").slice(0, 12);
    assert.ok(html.includes(`"${file}?v=${version}"`), "Rebuild " + file);
  }
});
