import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

const page = "dist/index.html";
const html = readFileSync(page, "utf8").replace(
  /(src|href)="(app\.js|backup\.js|seed\.js|style\.css)(?:\?v=[a-f0-9]+)?"/g,
  (_, attr, file) => {
    const digest = createHash("sha256")
      .update(readFileSync("dist/" + file))
      .digest("hex")
      .slice(0, 12);
    return `${attr}="${file}?v=${digest}"`;
  },
);
writeFileSync(page, html);
