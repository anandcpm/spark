# Spark — Engineering Specification & Codex Handoff

Version 1.2 · [Product requirements](Spark-PRD.md)

**Spark by Anew — Ideas in motion.**

## 1. Repository and scope

[anandcpm/spark](https://github.com/anandcpm/spark) is private. The repository restores Spark branding and retains the original static UI and storage contract. GitHub Pages is the planned hosting target. This document describes a future release. The original Sites deployment remains independent.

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

## 5. Local development

Run `python3 -m http.server 8417 --bind 127.0.0.1 -d dist` and open http://127.0.0.1:8417/. Use a clean browser profile and synthetic fixtures. Keep the seed empty and exclude backups, credentials and Sites metadata from Git.

## 6. P1 — GitHub Pages release procedure

**Privacy decision.** Keep the repository private. Personal private repositories require GitHub Pro or another eligible plan. Assume the published app and every file it serves are public. If Pages is unavailable or the app must be access-controlled, stop before publishing and keep using the local version.

Pages serves static files. Ideas and attachments stay in browser localStorage. There is no application login, hosted database, server backup or automatic device sync. Other projects served from the same scheme, host and port share storage access even under different paths. Use a dedicated trusted origin before importing sensitive data if other projects share the host.

### First deployment

1. Confirm the plan supports Pages from a private repository and approve public access to the static app. In [repository settings](https://github.com/anandcpm/spark/settings/pages), choose **Pages → Build and deployment → Source → GitHub Actions**.
2. Create `.github/workflows/pages.yml` using GitHub’s [static Pages workflow guidance](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Start with `workflow_dispatch` only. Restrict deployment to `refs/heads/main` and use a single Pages concurrency group.
3. In the build job grant `contents: read`, check out the selected commit, set up Node 24, and run `node --check` on each JavaScript file in `dist/` followed by `node --test`. Fail the job on any error. No dependency install or bundle step is required.
4. Check that `dist/index.html` references assets with relative URLs under the project path. Inspect the empty seed and asset list. Use `actions/configure-pages` and `actions/upload-pages-artifact` with path `./dist`. Never upload the repository root or documentation.
5. Make the deploy job depend on the build. Grant `pages: write` and `id-token: write`, select environment `github-pages`, run `actions/deploy-pages` with step ID `deployment`, and set the environment URL to `${{ steps.deployment.outputs.page_url }}`. Use supported action releases from GitHub's current template.
6. Merge the reviewed workflow into main. In **Actions**, select the workflow and choose **Run workflow → main**. Check both job logs and use the returned URL. The expected default is https://anandcpm.github.io/spark/. Verify HTTPS and complete the P1 checklist before moving data.
7. For subsequent releases, rerun the workflow on reviewed main. Record the deployed commit. To roll back, revert the regression on main and run the workflow again. Export data first and verify schema compatibility. Rolling back files does not restore browser records. To take the site offline use **Settings → Pages → Unpublish site**.

See [GitHub Pages publishing sources and plan requirements](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## 7. Manual migration and recovery

1. On the original Sites or local origin, choose **Export ideas**. Keep the JSON private and unchanged. Back up any existing destination data separately.
2. On the verified destination, select **Import backup**. Spark accepts legacy bare arrays or v1 envelopes. Invalid batches and duplicate IDs must fail before writing. Confirm the merge only if matching IDs should be replaced. Unrelated IDs remain.
3. Reload and compare counts by space, IDs, PRDs, links and downloaded attachments. Export again and test restoration in a fresh profile. Keep the original data until verified.
4. For another device repeat the transfer manually. Avoid concurrent edits because import replaces matching records without conflict resolution. On quota failure preserve the source backup and retry with sufficient browser storage.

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

Integrate fields into the existing idea model or separate owner-scoped related table, with defaults for legacy records. Increment backup format to version 2 when these fields are written; keep v1 import compatibility and default absent fields without changing existing notes. Retain created/updated timestamps and document manual merge behavior. Keep result links distinct from general resources.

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
- [ ] Confirm private repo visibility, eligible plan and approved site audience.
- [ ] Verify only the intended static assets are published, with no private records.
- [ ] Test HTTPS, project-path asset loading, refresh and mobile navigation.
- [ ] Exercise P0 with synthetic data and verify storage survives a redeploy.
- [ ] Test backup restoration in another profile, invalid imports, quota failure and rollback.

### P2 release gate
- [ ] Existing title-only, notes-only and PRD-heavy ideas remain editable.
- [ ] Next action, desired outcome and progress are optional, searchable and preserved across reloads and manual backup transfers.
- [ ] Flexible stage transitions work; realizing and reopening preserve notes and result details.
- [ ] Archive/restore is non-destructive; active and realized review counts are correct.
- [ ] V2 backup includes new fields; V1 fixtures import without data loss; unsupported versions fail safely.
- [ ] Category changes stay within the selected space, and preserve unrelated ideas.
- [ ] Review thresholds are user-configured; no invented scoring or automatic AI changes.
