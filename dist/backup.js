function parseBackup(input, spaces, stages) {
  const rows = Array.isArray(input)
    ? input
    : input?.version === 1 && input.ideas;
  if (!Array.isArray(rows)) throw Error("Expected a v1 backup or an array");
  const ids = new Set();
  return rows.map((row, index) => {
    function check(valid, field) {
      if (!valid) throw Error(`Idea ${index + 1}: invalid ${field}`);
    }
    check(
      typeof row?.id === "string" && row.id.trim() && !ids.has(row.id),
      "or duplicate ID",
    );
    ids.add(row.id);
    check(
      typeof row.title === "string" &&
        row.title.trim() &&
        row.title.length <= 250,
      "title",
    );
    check(spaces.includes(row.space), "space");
    check(stages.includes(row.stage), "status");
    const item = { priority: "Normal", star: false, attachments: [], ...row };
    check(["High", "Normal", "Low"].includes(item.priority), "priority");
    check(typeof item.star === "boolean", "pin");
    for (const field of [
      "category",
      "summary",
      "notes",
      "tags",
      "prd",
      "links",
      "created",
      "updated",
    ]) {
      if (!Object.hasOwn(item, field)) item[field] = "";
      check(typeof item[field] === "string", field);
    }
    check(item.category.length <= 100, "category");
    check(Array.isArray(item.attachments), "attachments");
    for (const file of item.attachments) {
      check(
        typeof file?.name === "string" &&
          file.name.trim() &&
          typeof file.data === "string" &&
          /^data:[^,]*;base64,/.test(file.data),
        "attachment",
      );
      const encoded = file.data.slice(file.data.indexOf(",") + 1);
      check(
        encoded.length <= 1398104 && /^[a-zA-Z0-9+/]*={0,2}$/.test(encoded),
        "attachment encoding",
      );
      let bytes;
      try {
        bytes = atob(encoded).length;
      } catch {
        check(false, "attachment encoding");
      }
      check(bytes <= 1024 * 1024, "attachment size");
    }
    return item;
  });
}
if (typeof module !== "undefined") module.exports = parseBackup;
