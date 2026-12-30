# Spark — Engineering Specification & Codex Handoff

Version 1.1 | December 30, 2026 | Product source of truth: Spark-PRD.md v1.2

**Spark by Anew — Ideas in motion.**  
Product category: Idea-to-reality tracker.

## 1. Mission for Codex

Spark is the approved name of the idea-to-reality tracker in the Anew portfolio. The hosted prototype was previously branded Build; restore Spark without losing data. Start by establishing a faithful, reproducible baseline, then iterate in small reviewed commits. Use the existing code if supplied; do not rewrite the UI or replace the persistence layer without approval. The PRD defines intent and priorities; this document defines implementation details.

**Reference hosted app:** https://[private-host] (private; legacy slug intentionally retained to preserve browser-local data). Do not confuse the hosted Sites source repository with a GitHub repository. A GitHub repo named `spark` is a proposed destination, not a verified existing repo.

## 2. Last verified hosted source baseline (December 30, 2026)

Static single-page app with no dependency installation or bundler required.

```
.openai/hosting.json    # ChatGPT Sites project identity and static dist directory
dist/
  index.html           # sidebar, space cards, views, modal form and resources
  style.css            # responsive Tandem-style visual language
  app.js               # state, rendering, filters, editor, import/export
  seed.js              # private initial records (never publish in a public repo)
  favicon.svg          # Current Build icon; replace with Spark brand icon
```

- Browser: plain HTML/CSS/JavaScript; no server endpoints, authentication SDK, backend database or AI API.
- Current deployment is owner-private; browser localStorage persists records on the current origin.
- Internal key: `spark-ideas-v1` — KEEP EXACTLY for rebrand compatibility. The key is implementation detail, not a brand label.
- Initial data from `window.SPARK_SEED`; existing valid stored arrays (including empty arrays) take precedence. Export before clearing browser data.
- Existing backup envelope: `{ "version": 1, "ideas": [...] }`; import also accepts bare arrays and merges by ID. Both old Spark and Build JSON backups must remain importable in Spark.

## 3. Data contract (current)

```ts
type Space = "Personal" | "Work" | "Business";
type Stage = "Captured" | "Exploring" | "Drafting" | "Ready" | "Executing" | "Realized";
type Priority = "Low" | "Normal" | "High";
type Attachment = { name: string; data: string }; // data URL, base64
type Idea = {
  id: string; // opaque stable identifier; UUID for new records
  title: string; // required, trimmed
  space: Space;
  category: string;
  stage: Stage;
  priority: Priority;
  star: boolean;
  summary: string;
  notes: string;
  tags: string;  // comma-separated
  prd: string;   // Markdown
  links: string; // newline-separated URLs
  attachments: Attachment[];
  created: string; // date ISO YYYY-MM-DD in legacy data
  updated: string; // ISO date or timestamp in legacy data
};
```

Defaults: Personal unless space context selected; Captured unless lane/Realized context selected; Normal priority; blank optional strings; false star; empty attachments. Title max 250 characters; category max 100. Existing IDs are not all UUIDs; do not force UUID-only validation on legacy import.

## 4. UI requirements and behavior

- Sidebar 220–276 px on desktop; collapsed/off-canvas on narrower screens. Overview: All ideas, Important, PRD drafts, Realized; Spaces: Personal, Work, Business; import/export and profile footer.
- Main workspace: heading, primary New idea button, three pastel cards, live overview counts, search, status/sort dropdowns, list/board switch.
- List: collapsible category groups (fallback to space); title, vision, category, space/status chips, PRD indicator, optional priority, star. Board: six horizontally scrollable lifecycle lanes; click to edit, plus to capture in a stage (no drag-and-drop in MVP).
- Modal: Title, Space, Category, Status, Priority, Vision, Notes/Lean PRD/Resources tabs; tag input; pin; save/cancel/delete. Save is explicit. PRD template contains problem, target users, proposed solution, MVP scope, success metrics, risks/questions and next steps.
- Brand: **Spark — Ideas in motion.** Include a subtle “by Anew” signature and a simple lightbulb or spark icon. Keep blue #325deb, text #172139, light sidebar #f7f9fd; pastel Personal blue, Work peach, Business lavender. Responsive and keyboard accessible; clear focus; use native dialog, accessible labels, readable fonts. Avoid decorative complexity.

## 5. Local baseline and repo delivery

1. Obtain authorized source checkout or export from Sites; do not scrape user data from the live page. Inspect repo, status and existing README/AGENTS.md.
2. If source not supplied, ask for it or create a faithful clean-room baseline based on this spec; distinguish that from a direct source export.
3. Add a README with local run steps and a `docs/` folder with PRD/spec. Keep hosting identity and platform-only metadata out of a new external repo unless deliberately hosting through Sites.
4. Replace private seed records with synthetic examples or empty seed in any new external repository or deployment, even if the repo is private. Keep real seed content in an encrypted/private user backup instead. Do not commit authentication secrets, `.env`, tokens or personal data.
5. Serve locally with `python3 -m http.server 8000 -d dist` then open http://localhost:8000. Use a fresh browser profile or backed-up data for QA. Run `node --check dist/app.js` and `node --check dist/seed.js`.
6. If GitHub is desired, confirm the intended repository/visibility first; prefer private. Commit baseline before subsequent changes. Do not publish or provision external infrastructure without explicit instruction.

## 6. Proposed P1 architecture (not implemented)

Recommended: Vercel for frontend hosting and Supabase Auth, Postgres and private Storage for cross-device persistence, following Tandem's broad architectural pattern where practical. These are proposed choices, not provisioned services. Inspect actual repository conventions and get approval before creating infrastructure. Keep vanilla JS if adequate; move to a framework only if justified.

```
Vercel-hosted browser UI
  ├─ Supabase Auth (sign-in and session token)
  ├─ Supabase database API → Postgres (owner-scoped RLS)
  └─ Supabase Storage API → private attachment bucket
```

- Auth: use supported sign-in method, per-user isolation; no shared workspace until separately designed. Browser holds only public client configuration. Service-role credentials never enter client code.
- Database: `ideas` table with `id text`, `owner_id uuid`, title/space/category/stage/priority/star/summary/notes/tags/prd/links, created_at and updated_at. Primary or unique key (owner_id,id); foreign key owner_id to auth user. Attachment rows must reference the parent through a composite foreign key (owner_id, idea_id) so metadata cannot link across accounts. Check allowed enum values, nonblank trimmed title, and field limits; timestamps normalized to UTC with legacy date precision documented.
- Files: `idea_attachments` metadata (owner_id, idea_id, attachment ID, filename, MIME, bytes, object key, timestamps); private bucket with owner-prefixed object names, owner-based access policies, safe downloads. Validate type/size, sanitize filenames, avoid executing user-provided HTML. Define deletion and orphan cleanup behavior.
- RLS on all user-owned rows: authenticated user can read/create/update/delete only their own records; INSERT/UPDATE checks verify owner_id. Authorize SELECT/DELETE via USING (auth.uid() = owner_id), INSERT via WITH CHECK, and UPDATE via both USING and WITH CHECK; deny anonymous access. Apply analogous owner/path policies to the private bucket. Test with two independently authenticated users, including direct API attempts and storage paths. No public access to private work content.
- Persistence abstraction: `listIdeas()`, `createIdea(idea)`, `updateIdea(id, patch, version)`, `deleteIdea(id)`, `exportBackup()`, `importBackup()`. Start with local adapter; add remote adapter behind same contract. Never silently fall back to stale local data on sync failure. Use explicit error, retry and conflict handling.
- Concurrent updates: optimistic revision or conditional updated_at, reject conflicting writes with reload/reconcile UI. No last-write-wins without user-visible behavior.
- Deployment decision: propose Vercel frontend hosting with Supabase authentication and database authorization. Keep the application shell free of private data; require authentication before fetching records. Select a sign-in method and redirect origins after inspecting actual Tandem conventions. Configure only public Supabase URL and publishable/anon client key in the frontend; keep server-only secrets off the frontend. Document local, preview and production redirect configuration, and separate test from production data. Do not treat GitHub Pages or a private Git repo as private runtime. Validate authorization in database and object storage regardless of host.

## 7. Migration and compatibility plan

1. On current hosted origin, export JSON backup with all existing ideas and attachments; retain it unchanged.
2. Account sign-in on new deployment; show explicit import workflow, preview counts, select file, confirm.
3. Validate envelope/schema, record IDs, enum values and safe field types; preserve notes, Markdown, tags and links. Reject malformed rows and duplicate IDs within batch with clear diagnostics before writes. Never execute imported data.
4. For owner-scoped matching IDs, show merge plan; preserve other ideas. Upload attachments privately, preserving metadata. Handle partial failures with retry/rollback and report them.
5. Verify per-space counts, IDs, PRD text, status, attachments, links and a second-device login. Export remote state and perform a restore dry run.
6. Retain legacy backup until verification; do not clear original localStorage. Keep existing URL for backwards compatibility. If a new origin is desired, migrate via explicit import/export.

## 8. Proposed P2 — idea-to-reality enhancements

Spark must evolve beyond storing notes. Keep capture friction low: all the following fields are optional; stage changes never force completion data.

### Proposed additive model

```ts
type IdeaMomentum = {
  nextAction: string;          // one meaningful next step, not a task backlog
  desiredOutcome: string;      // what would success look like?
  progressUpdate: string;      // most recent progress summary
  progressUpdatedAt: string | null;
  executionLinks: string[];    // validated HTTP(S) links to artifacts, Tandem, GitHub
  realizedOutcome: string;     // what shipped, changed, or became reality
  resultLinks: string[];
  realizedAt: string | null;   // ISO date/time, explicitly editable
  lessonsLearned: string;
  archivedAt: string | null;
};
```

Integrate fields into the existing idea model or separate owner-scoped related table, with defaults for legacy records. Increment backup format to version 2 when these fields are written; keep v1 import compatibility and default absent fields without changing existing notes. Retain created/updated timestamps and use updated revision for concurrent writes. Keep result links distinct from general resources.

### Interaction contracts

| Feature | Behavior | Acceptance |
|---|---|---|
| Momentum | Detail/editor adds a compact “Next action” and optional outcome/progress fields. | Title-only ideas still save; next action is visible without opening a PRD; updating it does not change stage. |
| Execution links | Attach external implementation artifacts via URLs. Never mirror a task backlog. | Valid links open safely; no integrations or write-back required. |
| Realization | Moving to Realized reveals optional outcome, result links, date and learning. | User may save without filling these fields; later edit or reopen preserves outcome history. |
| Review | Show active, stalled (only after user-configured threshold), realized and archived ideas; make next action visible. | Counts are derived from selected space/filter; no fabricated scores; without threshold, show last progress update rather than claiming stalled. |
| Archive | Explicitly archive/restore without deleting. | Archived ideas disappear from active views but remain searchable in Archive and included in backups; restore retains all fields. |
| Category management | Rename/reassign categories within a space. | Same category name in another space is unaffected; existing ideas are retained. |

Definitions: active = non-archived and not Realized. Archive is orthogonal to stage. Realized is a stage, not a deletion. If re-opened, existing realization details remain unless the user edits them. Do not imply all ideas must progress.

### Explicitly excluded from P0–P2

AI-assisted elaboration, automated scoring/notifications, version history, shared workspaces and MCP capture are exploratory P3 work. Add only with separate approval and testable requirements. AI output must never overwrite notes without a preview and user confirmation.

## 9. Testing and acceptance checklist

### P0 regression
- [ ] Spark brand, title, tagline, portfolio attribution, favicon and export filenames display correctly; URL and storage key unchanged.
- [ ] Valid existing stored array loads without seed duplication; empty stored array remains empty.
- [ ] Create title-only idea in each space, edit summary/category/notes/tags, reload and verify.
- [ ] Filter/search including PRD content, star, priority sort, category grouping, list/board, status change.
- [ ] Create/modify/download Markdown PRD; confirm original two private drafts remain intact.
- [ ] Add/remove/download allowed attachment; reject oversized file; quota failure shows warning and retains previous data.
- [ ] Export/import JSON preserves records; old Spark and Build backups import; invalid backup does not overwrite data.
- [ ] Confirm delete and cancel; verify mobile navigation, narrow layout, keyboard focus and form labels.
- [ ] No personal or work content in public assets, logs or tests.

### P1 release gate
- [ ] Two-account RLS/storage isolation and negative-access tests (read/write/delete).
- [ ] Cross-device sync, reload, logout, session expiry and failed-network handling.
- [ ] Migration backup, counts, record and attachment round trip, retries and conflict handling.
- [ ] No secret in repository, browser bundle or logs; private deployment verified.
- [ ] Document setup, environment variables, migrations, release/rollback and backup procedure.

### P2 release gate
- [ ] Existing title-only, notes-only and PRD-heavy ideas remain editable.
- [ ] Next action, desired outcome and progress are optional, searchable and preserved across refresh and devices.
- [ ] Flexible stage transitions work; realizing and reopening preserve notes and result details.
- [ ] Archive/restore is non-destructive; active and realized review counts are correct.
- [ ] V2 backup includes new fields; V1 fixtures import without data loss; unsupported versions fail safely.
- [ ] Category changes stay within the selected space, and user isolation is maintained.
- [ ] Review thresholds are user-configured; no invented scoring or automatic AI changes.

## 10. Implementation sequence for Codex

1. Inspect existing repo; record baseline and identify any gaps against verified MVP. Do not assume code is present locally.
2. Propose a short plan and decisions; deliver only P0 unless asked to implement P1.
3. Version baseline (e.g., tag v0.1.0). Test, then commit changes separately with clear messages.
4. For P1, propose DB/RLS migration, auth and storage architecture; get approval before provisioning or deployment.
5. Build and test adapter + migration behind original UI. Release only after acceptance gates.
6. Implement P2 momentum, realization and review in bounded increments only after P1 stability or explicit approval of a local-first variation. Keep v1 imports and version 2 backups covered.
7. P3 remains out of scope until prioritized.
8. End with changed files, commands, tests passed/failed, known limitations and remaining decisions.

