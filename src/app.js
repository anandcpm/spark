import { db, loadWorkspace, saveWorkspace } from "./cloud.js";
("use strict");
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const icons = {
  spark:
    '<path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2z"/>',
  layers: '<path d="m12 2 10 6-10 6L2 8zM2 12l10 6 10-6M2 16l10 6 10-6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  briefcase:
    '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V3h8v4M3 12h18M10 12v2h4v-2"/>',
  store:
    '<path d="M4 10v11h16V10M2 10l3-7h14l3 7M2 10a4 4 0 0 0 7 2 4 4 0 0 0 6 0 4 4 0 0 0 7-2M9 21v-7h6v7"/>',
  star: '<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
  bulb: '<path d="M9 18h6m-5 3h4M8 15c0-1-1-2-2-3a7 7 0 1 1 12 0c-1 1-2 2-2 3v1H8z"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  file: '<path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1"/>',
  columns:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-16v16"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v7m4-7v7"/>',
  shield: '<path d="M12 2 4 5v7c0 5 4 8 8 10 4-2 8-5 8-10V5zM8 12l3 3 5-6"/>',
  rocket:
    '<path d="M9 15l-3 3m9-3-6-6c4-5 8-6 12-6 0 4-1 8-6 12zM9 9H5l-3 5 6 1m7 0v4l-5 3-1-6"/><circle cx="16" cy="8" r="1.5"/>',
};
function icon(n, cls = "") {
  return (
    '<i data-icon="' +
    n +
    '" class="' +
    cls +
    '"><svg viewBox="0 0 24 24" aria-hidden="true">' +
    (icons[n] || icons.spark) +
    "</svg></i>"
  );
}
function hydrate() {
  for (const el of $$("i[data-icon]:empty"))
    el.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      (icons[el.dataset.icon] || icons.spark) +
      "</svg>";
}
const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const spaces = ["Personal", "Work", "Business"],
  stages = [
    "Captured",
    "Exploring",
    "Drafting",
    "Ready",
    "Executing",
    "Realized",
  ],
  spaceIcons = { Personal: "user", Work: "briefcase", Business: "store" },
  key = "spark-ideas-v1",
  day = () => new Date().toISOString().slice(0, 10);
let data = [],
  revision = null,
  account = null,
  saving = false;
const gate = $("#gate"),
  login = $("#login"),
  message = $("#authMessage");
function lock() {
  account = null;
  revision = null;
  data = [];
  draftAttachments = [];
  editor.close();
  form.reset();
  $("#items").replaceChildren();
  $("#workspace").hidden = true;
  gate.hidden = false;
  login.hidden = false;
  $("#password").value = "";
  $("#retry").hidden = $("#leave").hidden = true;
}
async function start() {
  if (!db) {
    login.hidden = true;
    message.textContent =
      "Spark’s Supabase project has not been configured yet.";
    return;
  }
  $("#signin").disabled = true;
  try {
    const {
      data: { session },
      error,
    } = await db.auth.getSession();
    if (error) throw error;
    if (!session) {
      lock();
      message.textContent = "";
      return;
    }
    login.hidden = true;
    message.textContent = "Opening your workspace…";
    account = session.user.id;
    const doc = await loadWorkspace();
    if (account !== session.user.id) return;
    data = parseBackup(doc.ideas, spaces, stages);
    revision = doc.revision;
    $("#account").textContent = session.user.email;
    $("#avatar").textContent = session.user.email[0].toUpperCase();
    try {
      $("#migrate").hidden = !JSON.parse(localStorage.getItem(key))?.length;
    } catch {
      $("#migrate").hidden = true;
    }
    render();
    message.textContent = "";
    gate.hidden = true;
    $("#workspace").hidden = false;
  } catch {
    message.textContent =
      "Could not load your ideas. Check the connection and database setup.";
    $("#retry").hidden = $("#leave").hidden = false;
  } finally {
    clearTimeout(window.sparkStartup);
    $("#signin").disabled = false;
    $("#signin").textContent = "Sign in";
  }
}
login.onsubmit = async (e) => {
  e.preventDefault();
  $("#signin").disabled = true;
  $("#signin").textContent = "Connecting…";
  message.textContent = "";
  try {
    const { error } = await db.auth.signInWithPassword({
      email: $("#email").value.trim(),
      password: $("#password").value,
    });
    if (error) throw error;
    $("#password").value = "";
    await start();
  } catch {
    message.textContent =
      "Sign-in failed. Check your email, password and connection.";
  } finally {
    $("#signin").disabled = false;
    $("#signin").textContent = "Sign in";
  }
};

$("#logout").onclick = $("#leave").onclick = async () => {
  if (saving) return;
  lock();
  login.hidden = true;
  try {
    await db.auth.signOut({ scope: "local" });
  } finally {
    sessionStorage.removeItem("spark.auth");
    location.reload();
  }
};
db?.auth.onAuthStateChange((event, session) => {
  if (account && (!session || session.user.id !== account)) {
    lock();
    location.reload();
  }
});
$("#migrate").onclick = async () => {
  try {
    const rows = parseBackup(
      JSON.parse(localStorage.getItem(key)),
      spaces,
      stages,
    );
    const existing = new Set(data.map((i) => i.id));
    const fresh = rows.filter((i) => !existing.has(i.id));
    if (!fresh.length)
      return toast("All browser IDs already exist in this account.");
    if (
      confirm(
        "Copy " +
          fresh.length +
          " ideas and attachments from this browser into " +
          $("#account").textContent +
          "? Existing IDs will be skipped. Browser copies will remain.",
      )
    ) {
      if (await persist([...data, ...fresh])) toast("Browser ideas copied.");
    }
  } catch {
    toast("Could not read the browser backup. No ideas were copied.");
  }
};
let view = "All ideas",
  mode = "list",
  collapsed = new Set(),
  currentId = null,
  draftAttachments = [],
  toastTimer;
const form = $("#form"),
  editor = $("#editor");
function toast(s) {
  (editor.open ? editor : document.body).append($("#toast"));
  $("#toast").textContent = s;
  $("#toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 3500);
}
async function persist(next) {
  if (!account || saving) return false;
  const owner = account;
  saving = true;
  $("#workspace").inert = true;
  form.inert = true;
  try {
    const saved = await saveWorkspace(revision, next);
    if (owner !== account) return false;
    revision = saved;
    data = next;
    render();
    return true;
  } catch (error) {
    if (account === owner) alert(error.message);
    return false;
  } finally {
    saving = false;
    $("#workspace").inert = false;
    form.inert = false;
  }
}
editor.oncancel = (e) => {
  if (saving) e.preventDefault();
};
const views = [
  ["All ideas", "layers"],
  ["Important", "star"],
  ["PRD drafts", "file"],
  ["Realized", "check"],
];
function match(x, v) {
  return (
    v === "All ideas" ||
    (v === "Important" && x.star) ||
    (v === "PRD drafts" && !!x.prd?.trim()) ||
    (v === "Realized" && x.stage === "Realized") ||
    x.space === v
  );
}
function go(v) {
  view = v;
  $("#search").value = "";
  $("#stageFilter").value = "";
  collapsed.clear();
  $("#sidebar").classList.remove("shown");
  $("#shade").hidden = true;
  render();
}
function renderNav() {
  const n = (v, i) =>
    '<button class="nav ' +
    (view === v ? "active" : "") +
    '" data-view="' +
    v +
    '">' +
    icon(i, spaces.includes(v) ? "tone-" + v.toLowerCase() : "") +
    esc(v) +
    '<span class="count">' +
    data.filter((x) => match(x, v)).length +
    "</span></button>";
  $("#nav").innerHTML =
    '<div class="nav-section">Overview</div>' +
    views.map((x) => n(...x)).join("") +
    '<div class="nav-section">Spaces</div>' +
    spaces.map((x) => n(x, spaceIcons[x])).join("");
  $("#spaceCards").innerHTML = spaces
    .map(
      (s) =>
        '<button class="space-card tone-' +
        s.toLowerCase() +
        (view === s ? " selected" : "") +
        '" data-view="' +
        s +
        '">' +
        icon(spaceIcons[s]) +
        "<strong>" +
        s +
        "</strong><small>" +
        data.filter((x) => x.space === s && x.stage !== "Realized").length +
        ' active ideas</small><span class="space-art" aria-hidden="true"></span></button>',
    )
    .join("");
  $$("[data-view]").forEach((b) => (b.onclick = () => go(b.dataset.view)));
}
function getList() {
  let query = $("#search").value.trim().toLowerCase(),
    f = $("#stageFilter").value,
    sort = $("#sort").value;
  return data
    .filter(
      (x) =>
        match(x, view) &&
        (!f || x.stage === f) &&
        (!query ||
          [x.title, x.space, x.category, x.summary, x.notes, x.tags, x.prd]
            .join(" ")
            .toLowerCase()
            .includes(query)),
    )
    .sort((a, b) =>
      sort === "title"
        ? a.title.localeCompare(b.title)
        : sort === "priority"
          ? ({ High: 0, Normal: 1, Low: 2 }[a.priority] ?? 1) -
            ({ High: 0, Normal: 1, Low: 2 }[b.priority] ?? 1)
          : String(b.updated).localeCompare(String(a.updated)),
    );
}
function render() {
  renderNav();
  $("#heading").textContent = view;
  $("#subtitle").textContent = {
    "All ideas": "A place for every possibility.",
    Important: "Ideas you want to keep in focus.",
    "PRD drafts": "From idea to product requirements.",
    Realized: "Ideas brought to life.",
    Personal: "Ideas for life outside of work.",
    Work: "Ideas for your professional world.",
    Business: "Ideas for your ventures.",
  }[view];
  let relevant = data.filter((x) => match(x, view));
  $("#overview").innerHTML =
    "<span><b>" +
    relevant.length +
    "</b> ideas</span><span><b>" +
    relevant.filter((x) => x.stage === "Captured" || x.stage === "Exploring")
      .length +
    "</b> exploring</span><span><b>" +
    relevant.filter((x) => x.prd?.trim()).length +
    "</b> PRDs</span><span><b>" +
    relevant.filter((x) => x.stage === "Realized").length +
    "</b> realized</span>";
  $("#listView").classList.toggle("selected", mode === "list");
  $("#boardView").classList.toggle("selected", mode === "board");
  $("#listView").setAttribute("aria-pressed", mode === "list");
  $("#boardView").setAttribute("aria-pressed", mode === "board");
  renderItems();
}
function card(x, board = false) {
  let meta =
    '<div class="meta"><span class="chip tone-' +
    x.space.toLowerCase() +
    '">' +
    esc(x.space) +
    "</span>" +
    (!board
      ? '<span class="chip status" data-stage="' +
        esc(x.stage) +
        '">' +
        esc(x.stage) +
        "</span>"
      : "") +
    (x.prd?.trim()
      ? '<span class="chip" style="background:#edf2ff;color:#385fc5">PRD</span>'
      : "") +
    (x.priority === "High" ? '<span class="priority">High</span>' : "") +
    "</div>";
  return (
    '<div class="' +
    (board ? "board-card" : "idea-row") +
    '">' +
    (!board ? icon("bulb", "bulb") : "") +
    '<button class="idea-main" data-open="' +
    esc(x.id) +
    '"><div class="idea-copy"><strong>' +
    esc(x.title) +
    "</strong>" +
    (x.summary ? "<p>" + esc(x.summary) + "</p>" : "") +
    (x.category ? '<div class="subcat">' + esc(x.category) + "</div>" : "") +
    "</div>" +
    meta +
    '</button><button class="star" data-star="' +
    esc(x.id) +
    '" aria-label="Pin ' +
    esc(x.title) +
    '" aria-pressed="' +
    !!x.star +
    '">' +
    icon("star") +
    "</button></div>"
  );
}
function renderItems() {
  let list = getList();
  let html = "";
  if (mode === "board") {
    html =
      '<div class="board">' +
      stages
        .map((s) => {
          let items = list.filter((x) => x.stage === s);
          return (
            '<section class="lane"><h3>' +
            esc(s) +
            ' <span class="chip status">' +
            items.length +
            "</span></h3>" +
            items.map((x) => card(x, true)).join("") +
            '<button class="add-group" data-addstage="' +
            s +
            '">' +
            icon("plus") +
            " Add idea</button></section>"
          );
        })
        .join("") +
      "</div>";
  } else if (!list.length) {
    html =
      '<div class="empty">' +
      icon("bulb") +
      "<h3>" +
      (data.some((x) => match(x, view))
        ? "No matching ideas"
        : "Nothing here yet") +
      "</h3><p>" +
      (data.some((x) => match(x, view))
        ? "Try another search or status filter."
        : "Capture the first idea in this space.") +
      '</p><button class="primary" data-addstage="' +
      (view === "Realized" ? "Realized" : "Captured") +
      '">' +
      icon("plus") +
      " New idea</button></div>";
  } else {
    const groups = [...new Set(list.map((x) => x.category?.trim() || x.space))];
    html = groups
      .map((g) => {
        let items = list.filter((x) => (x.category?.trim() || x.space) === g);
        return (
          '<section class="group"><header class="group-head"><button data-collapse="' +
          esc(g) +
          '" aria-expanded="' +
          !collapsed.has(g) +
          '"><span style="display:flex;transform:rotate(' +
          (collapsed.has(g) ? -90 : 0) +
          'deg)">' +
          icon("chevron") +
          "</span>" +
          esc(g) +
          '<span class="count">' +
          items.length +
          '</span></button><button class="add-group" data-addgroup="' +
          esc(g) +
          '" aria-label="Add idea to ' +
          esc(g) +
          '">' +
          icon("plus") +
          "</button></header>" +
          (collapsed.has(g) ? "" : items.map((x) => card(x)).join("")) +
          "</section>"
        );
      })
      .join("");
  }
  $("#items").innerHTML = html;
  $$("[data-open]").forEach(
    (b) => (b.onclick = () => open(data.find((x) => x.id === b.dataset.open))),
  );
  $$("[data-star]").forEach(
    (b) =>
      (b.onclick = () =>
        persist(
          data.map((x) =>
            x.id === b.dataset.star
              ? { ...x, star: !x.star, updated: new Date().toISOString() }
              : x,
          ),
        )),
  );
  $$("[data-collapse]").forEach(
    (b) =>
      (b.onclick = () => {
        let g = b.dataset.collapse;
        collapsed.has(g) ? collapsed.delete(g) : collapsed.add(g);
        renderItems();
      }),
  );
  $$("[data-addstage]").forEach(
    (b) => (b.onclick = () => open(null, { stage: b.dataset.addstage })),
  );
  $$("[data-addgroup]").forEach(
    (b) =>
      (b.onclick = () => {
        let g = b.dataset.addgroup,
          x = list.find((x) => (x.category?.trim() || x.space) === g);
        open(null, { space: x.space, category: x.category });
      }),
  );
}
function open(x, defaults = {}) {
  let item = x || {
    title: "",
    space: spaces.includes(view) ? view : "Personal",
    category: "",
    stage: view === "Realized" ? "Realized" : "Captured",
    priority: "Normal",
    summary: "",
    notes: "",
    tags: "",
    prd: "",
    links: "",
    star: view === "Important",
    attachments: [],
    ...defaults,
  };
  currentId = x?.id || null;
  draftAttachments = structuredClone(item.attachments || []);
  for (const k of [
    "title",
    "space",
    "category",
    "stage",
    "priority",
    "summary",
    "notes",
    "tags",
    "prd",
    "links",
  ])
    form.elements[k].value = item[k] || "";
  form.elements.star.checked = !!item.star;
  $("#editorTitle").textContent = x ? "Edit idea" : "New idea";
  $("#save").textContent = x ? "Save changes" : "Create idea";
  $("#delete").hidden = !x;
  $("#categories").innerHTML = [
    ...new Set(data.map((x) => x.category).filter(Boolean)),
  ]
    .map((x) => '<option value="' + esc(x) + '">')
    .join("");
  showTab("notes");
  renderAttachments();
  renderLinks();
  editor.showModal();
  form.elements.title.focus();
}
function showTab(t) {
  $$(".tab").forEach((b) =>
    b.classList.toggle("selected", b.dataset.tab === t),
  );
  $$(".panel").forEach((p) => (p.hidden = p.dataset.panel !== t));
}
function renderLinks() {
  $("#linkPreview").innerHTML = form.elements.links.value
    .split(/\n/)
    .map((s) => s.trim())
    .filter((s) => /^https?:\/\//i.test(s))
    .map(
      (s) =>
        '<div class="resource-row"><a href="' +
        esc(s) +
        '" target="_blank" rel="noopener noreferrer">' +
        esc(s) +
        "</a></div>",
    )
    .join("");
}
function renderAttachments() {
  $("#attachments").innerHTML = draftAttachments
    .map(
      (a, i) =>
        '<div class="resource-row"><span>' +
        esc(a.name) +
        '</span><button type="button" data-down="' +
        i +
        '">Download</button><button type="button" data-remove="' +
        i +
        '">Remove</button></div>',
    )
    .join("");
  $$("[data-down]").forEach(
    (b) =>
      (b.onclick = () => {
        let a = draftAttachments[+b.dataset.down];
        let link = document.createElement("a");
        link.href = a.data;
        link.download = a.name;
        link.click();
      }),
  );
  $$("[data-remove]").forEach(
    (b) =>
      (b.onclick = () => {
        draftAttachments.splice(+b.dataset.remove, 1);
        renderAttachments();
      }),
  );
}
function download(name, body, type) {
  let u = URL.createObjectURL(new Blob([body], { type })),
    a = document.createElement("a");
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
const safeName = (s) =>
  s
    .replace(/[^a-z0-9 -]/gi, "")
    .trim()
    .replace(/ +/g, "-")
    .slice(0, 80) || "idea";
form.onsubmit = async (e) => {
  e.preventDefault();
  const vals = Object.fromEntries(new FormData(form));
  if (!vals.title.trim()) return;
  let previous = data.find((x) => x.id === currentId),
    item = {
      ...previous,
      ...vals,
      title: vals.title.trim(),
      category: vals.category.trim(),
      star: form.elements.star.checked,
      id: currentId || crypto.randomUUID(),
      created: previous?.created || day(),
      updated: new Date().toISOString(),
      attachments: draftAttachments,
    };
  let next = currentId
    ? data.map((x) => (x.id === currentId ? item : x))
    : [...data, item];
  if (await persist(next)) {
    editor.close();
    if (!match(item, view)) go(item.space);
    toast(currentId ? "Idea updated" : "Idea captured");
  }
};
$("#delete").onclick = async () => {
  if (
    currentId &&
    confirm("Delete this idea and its attachments?") &&
    (await persist(data.filter((x) => x.id !== currentId)))
  ) {
    editor.close();
    toast("Idea deleted");
  }
};
$("#attachment").onchange = async (e) => {
  const target = draftAttachments;
  let files = [...e.target.files];
  $("#save").disabled = true;
  try {
    for (let file of files) {
      if (file.size > 1024 * 1024) {
        toast(file.name + " is larger than 1 MB");
        continue;
      }
      let result = await new Promise((res, rej) => {
        let reader = new FileReader();
        reader.onload = () => res(reader.result);
        reader.onerror = rej;
        reader.readAsDataURL(file);
      });
      if (target !== draftAttachments) return;
      target.push({ name: file.name, data: result });
    }
  } catch {
    toast("Could not read attachment");
  } finally {
    $("#save").disabled = false;
  }
  e.target.value = "";
  renderAttachments();
};
$("#stageFilter").insertAdjacentHTML(
  "beforeend",
  stages.map((s) => "<option>" + s + "</option>").join(""),
);
$("#stageInput").innerHTML = stages
  .map((s) => "<option>" + s + "</option>")
  .join("");
$("#new").onclick = () => open();
$("#search").oninput = renderItems;
$("#stageFilter").onchange = renderItems;
$("#sort").onchange = renderItems;
$("#listView").onclick = () => {
  mode = "list";
  render();
};
$("#boardView").onclick = () => {
  mode = "board";
  render();
};
$("#menu").onclick = () => {
  $("#sidebar").classList.add("shown");
  $("#shade").hidden = false;
};
$("#shade").onclick = () => {
  $("#sidebar").classList.remove("shown");
  $("#shade").hidden = true;
};
$("#close").onclick = $("#cancel").onclick = () => editor.close();
$$(".tab").forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
form.elements.links.oninput = renderLinks;
$("#template").onclick = () => {
  if (
    form.elements.prd.value.trim() &&
    !confirm("Replace the existing PRD with a blank template?")
  )
    return;
  form.elements.prd.value =
    "# " +
    (form.elements.title.value || "Idea") +
    "\n\n## Problem\n\n## Target users\n\n## Proposed solution\n\n## MVP scope\n- [ ] \n\n## Success metrics\n\n## Risks and open questions\n\n## Next steps\n";
};
$("#downloadPrd").onclick = () => {
  if (!form.elements.prd.value.trim()) {
    toast("Add PRD content first");
    return;
  }
  download(
    safeName(form.elements.title.value) + "-PRD.md",
    form.elements.prd.value,
    "text/markdown",
  );
};
$("#export").onclick = () =>
  download(
    "Spark-backup-" + day() + ".json",
    JSON.stringify({ version: 1, ideas: data }, null, 2),
    "application/json",
  );
$("#markdown").onclick = () =>
  download(
    "Spark-ideas-" + day() + ".md",
    "# Spark — Ideas\n\n" +
      spaces
        .map(
          (s) =>
            "## " +
            s +
            "\n\n" +
            data
              .filter((x) => x.space === s)
              .map(
                (x) =>
                  "### " +
                  x.title +
                  "\n\n- Status: " +
                  x.stage +
                  "\n- Priority: " +
                  x.priority +
                  "\n- Category: " +
                  (x.category || "—") +
                  "\n- Tags: " +
                  (x.tags || "—") +
                  "\n\n" +
                  (x.summary || "") +
                  "\n\n" +
                  (x.notes || "") +
                  "\n\n" +
                  (x.prd ? "#### Lean PRD\n\n" + x.prd + "\n\n" : "") +
                  (x.links || ""),
              )
              .join("\n\n---\n\n"),
        )
        .join("\n\n"),
    "text/markdown",
  );
$("#import").onclick = () => $("#importFile").click();
$("#importFile").onchange = async (e) => {
  try {
    let f = e.target.files[0];
    if (!f) return;
    const normalized = parseBackup(JSON.parse(await f.text()), spaces, stages);
    if (
      confirm(
        "Import " +
          normalized.length +
          " ideas? Matching IDs will be updated; other ideas will be preserved.",
      )
    ) {
      let map = new Map(data.map((x) => [x.id, x]));
      normalized.forEach((x) => map.set(x.id, x));
      if (await persist([...map.values()])) toast("Backup imported");
    }
  } catch (error) {
    toast(error instanceof SyntaxError ? "Invalid JSON backup" : error.message);
  } finally {
    e.target.value = "";
  }
};
hydrate();
start();
