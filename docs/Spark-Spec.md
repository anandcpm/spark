# Spark — Engineering Specification & Codex Handoff

Version 1.3 · [Product requirements](Spark-PRD.md)

**Spark by Anew — Ideas in motion.**

## 1. Repository and scope

[anandcpm/spark](https://github.com/anandcpm/spark) is public. The repository restores Spark branding and retains the original UI and v1 backup contract. GitHub Pages hosts the [public app](https://anandcpm.github.io/spark/). The original Sites deployment remains independent.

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
- The original Sites deployment is owner-private; browser localStorage persists records on the current origin.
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

## 5. Local development

Run `npm ci`, `npm test` and `npm run build` with Node 24. Commit the generated bundle. Run `python3 -m http.server 8417 --bind 127.0.0.1 -d dist` and open http://127.0.0.1:8417/. Use a clean browser profile and synthetic fixtures. Keep the seed empty and exclude backups, credentials and Sites metadata from Git.

## 6. P1 — GitHub Pages release procedure

**Visibility.** Source, commit history, workflow logs and published assets are public. Never commit real ideas or backups.

Pages serves the static client. Spark uses its own Supabase project. Email/password sessions persist in sessionStorage under spark.auth. All scripts on this Pages origin share the same trust boundary. Avoid unrelated untrusted projects on the same hostname. The public client key is not a secret.

Apply [setup.sql](../database/setup.sql) separately. Direct table grants are revoked and RLS is enabled with no client policies. Only authenticated users can call spark_read and spark_save. The functions run with a fixed empty search path and determine the owner exclusively from auth.uid(). A private row contains one complete JSON array and a random revision. A mismatched revision rejects the whole change. No cloud failure falls back to local data.

The document design keeps imports and attachments atomic. It transfers the entire array per save and is intended for small personal workspaces. Reload to refresh across devices. Keep public sign-ups and anonymous sign-ins disabled. Have an administrator create a confirmed account and verify two-user isolation before merging.

### Deployment and rollback

1. In [Pages settings](https://github.com/anandcpm/spark/settings/pages), select GitHub Actions as the publishing source.
2. Review changes before pushing to main. Each push runs [Deploy Spark](../.github/workflows/pages.yml). To redeploy manually, choose [Run workflow](https://github.com/anandcpm/spark/actions/workflows/pages.yml) on main.
3. The build checks JavaScript syntax, runs tests on Node 24 and verifies an empty seed. It stages only the six required assets from dist for upload. Only the deploy job can publish to the github-pages environment.
4. Check both jobs and verify HTTPS, relative assets, reload and backup restoration with synthetic records at https://anandcpm.github.io/spark/.
5. For rollback, export browser data, revert the regression on main and verify the new run. Redeployment cannot restore browser storage. To stop serving the app, disable the workflow and unpublish in Pages settings.

See [GitHub Pages publishing sources and plan requirements](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## 7. Manual migration and recovery

1. On the original Sites or local origin, choose **Export ideas**. Keep the JSON private and unchanged. Back up any existing destination data separately.
2. Sign in. For same-origin browser migration select **Copy browser ideas** to skip existing IDs. For backups select **Import backup**. Spark accepts legacy bare arrays or v1 envelopes. Invalid batches and duplicate IDs must fail before writing. Confirm the merge only if matching IDs should be replaced. Unrelated IDs remain.
3. Reload and compare counts by space, IDs, PRDs, links and downloaded attachments. Export again and test restoration in a fresh profile. Keep the original data until verified.
4. Sign in on a second device, reload and confirm the same data. Check stale writes are rejected and signing out hides the workspace. Keep the source backup until verified.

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

Integrate fields into the existing idea model, with defaults for legacy records. Increment backup format to version 2 when these fields are written; keep v1 import compatibility and default absent fields without changing existing notes. Retain created/updated timestamps and document manual merge behavior. Keep result links distinct from general resources.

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

### Historical P0 regression (browser-only baseline)
- [ ] Spark brand, title, tagline, portfolio attribution, favicon and export filenames display correctly; original site untouched and storage key unchanged.
- [ ] Valid existing stored array loads without seed duplication; empty stored array remains empty.
- [ ] Create title-only idea in each space, edit summary/category/notes/tags, reload and verify.
- [ ] Filter/search including PRD content, star, priority sort, category grouping, list/board, status change.
- [ ] Create/modify/download Markdown PRD; verify synthetic drafts survive a round trip.
- [ ] Add/remove/download allowed attachment; reject oversized file; quota failure shows warning and retains previous data.
- [ ] Export/import JSON preserves records; old Spark and Build backups import; invalid backup does not overwrite data.
- [ ] Confirm delete and cancel; verify mobile navigation, narrow layout, keyboard focus and form labels.
- [ ] No personal or work content in public assets, logs or tests.

### P1 release gate
- [ ] Confirm the repository and published app are public.
- [ ] Verify only the intended static assets are published, with no private records.
- [ ] Test HTTPS, project-path asset loading, refresh and mobile navigation.
- [ ] Exercise P0 with synthetic data and verify storage survives a redeploy.
- [ ] Test backup restoration in another profile, invalid imports, quota failure and rollback.

### P2 release gate
- [ ] Existing title-only, notes-only and PRD-heavy ideas remain editable.
- [ ] Next action, desired outcome and progress are optional, searchable and preserved across devices and backup transfers.
- [ ] Flexible stage transitions work; realizing and reopening preserve notes and result details.
- [ ] Archive/restore is non-destructive; active and realized review counts are correct.
- [ ] V2 backup includes new fields; V1 fixtures import without data loss; unsupported versions fail safely.
- [ ] Category changes stay within the selected space, and preserve unrelated ideas.
- [ ] Review thresholds are user-configured; no invented scoring or automatic AI changes.
