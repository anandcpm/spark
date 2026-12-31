const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");

const base = "https://anandcpm.github.io/spark/";
const html = readFileSync("dist/index.html", "utf8");
const head = html.split("</head>")[0];
const tags = [...head.matchAll(/<(?:meta|link)\s[^>]+>/g)].map(([tag]) =>
  Object.fromEntries(
    [...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [
      key,
      value,
    ]),
  ),
);
function field(name) {
  const matches = tags.filter(
    (tag) => (tag.property || tag.name || tag.rel) === name,
  );
  assert.equal(matches.length, 1, name);
  return matches[0].content || matches[0].href;
}

test("Static social previews use one consistent set of production URLs and copy", () => {
  const title = "Spark — Ideas in motion.";
  assert.deepEqual(
    [...head.matchAll(/<title>(.*?)<\/title>/g)].map((m) => m[1]),
    [title],
  );
  assert.equal(field("canonical"), base);
  const description = field("description");
  assert.ok(description.trim());
  for (const channel of ["og", "twitter"]) {
    assert.equal(field(channel + ":title"), title);
    assert.equal(field(channel + ":description"), description);
    assert.equal(field(channel + ":image"), base + "og-image.png");
  }
  assert.ok(field("og:image:alt").trim());
  assert.equal(field("twitter:image:alt"), field("og:image:alt"));
  assert.equal(field("og:url"), base);
  assert.equal(field("og:site_name"), "Spark");
  assert.equal(field("og:type"), "website");
  assert.equal(field("og:image:type"), "image/png");
  assert.equal(field("og:image:width"), "1200");
  assert.equal(field("og:image:height"), "630");
  assert.equal(field("twitter:card"), "summary_large_image");
  assert.equal(field("icon"), base + "favicon.png");
  assert.equal(field("apple-touch-icon"), base + "apple-touch-icon.png");
});

test("All three public PNGs have the intended dimensions and ship with Pages", () => {
  const workflow = readFileSync(".github/workflows/pages.yml", "utf8");
  const files = workflow.match(/cp dist\/\{([^}]+)\} site\//)[1].split(",");
  for (const [file, w, h] of [
    ["og-image.png", 1200, 630],
    ["favicon.png", 64, 64],
    ["apple-touch-icon.png", 180, 180],
  ]) {
    const png = readFileSync("dist/" + file);
    assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [w, h]);
    assert.ok(files.includes(file), file);
  }
});
