# Spark — Engineering Specification & Codex Handoff

Version 1.4 · [Product requirements](Spark-PRD.md)

**Spark — Ideas in motion.**

## 1. Repository and scope

[anandcpm/spark](https://github.com/anandcpm/spark) is public. The repository restores Spark branding and retains the original UI and v1 backup contract. GitHub Pages hosts the [public app](https://anandcpm.github.io/spark/). The original Sites deployment remains independent.

## 2. Implementation progress

**Production baseline** — [commit 1e1f677](https://github.com/anandcpm/spark/commit/1e1f677acecdbd240976e4323858b105f126e829). The core tracker and authenticated persistence are live. Section 8 remains a proposal. Further app changes are on hold.

| Area | Status | Evidence |
|---|---|---|
| Core tracker | Shipped | Three spaces, six stages, grouped list, board, search, PRDs, resources and v1 backups are available. |
| Private workspaces | Shipped in [PR #1](https://github.com/anandcpm/spark/pull/1) | Dedicated Supabase project with administrator-created email/password accounts. Public registration and anonymous sign-in are disabled. An anonymous workspace read returned HTTP 401. |
| Sign-in and branding | Shipped in [PR #2](https://github.com/anandcpm/spark/pull/2) | Spark illustration, centered sign-in form, accessible heading, startup retry and versioned asset URLs. [Pages deployment](https://github.com/anandcpm/spark/actions/runs/52873390966) succeeded. All six served assets matched the merge commit. |
| Legacy migration | Verified in production | Imported four ideas with two PRD drafts into an empty signed-in workspace. After reload, all 11 editable fields on each record matched the source, including full PRD text. The source contained no attachments. |

### Legacy compatibility

The original Build site used browser storage. Production Spark reads and saves the signed-in account’s workspace through Supabase. The legacy key `spark-ideas-v1` is used for optional same-origin migration. The public seed is empty. For a different origin, transfer records via a private JSON export as described in section 7. Keep both bare arrays and `{ "version": 1, "ideas": [...] }` importable.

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
- Brand: **Spark — Ideas in motion.** Use a simple lightbulb or spark icon. Keep blue #325deb, text #172139, light sidebar #f7f9fd; pastel Personal blue, Work peach, Business lavender. Responsive and keyboard accessible; clear focus; use native dialog, accessible labels, readable fonts. Avoid decorative complexity.

## 5. Local development

Run `npm ci`, `npm test` and `npm run build` with Node 24. Commit the generated bundle. Run `python3 -m http.server 8417 --bind 127.0.0.1 -d dist` and open http://127.0.0.1:8417/. Use a clean browser profile and synthetic fixtures. Keep the seed empty and exclude backups, credentials and Sites metadata from Git.

## 6. P1 — GitHub Pages release procedure

**Visibility.** Source, commit history, workflow logs and published assets are public. Never commit real ideas or backups.

Pages serves the static client. Spark uses its own Supabase project. Email/password sessions persist in sessionStorage under spark.auth. All scripts on this Pages origin share the same trust boundary. Avoid unrelated untrusted projects on the same hostname. The public client key is not a secret.

Apply [setup.sql](../database/setup.sql) separately. Direct table grants are revoked and RLS is enabled with no client policies. Only authenticated users can call spark_read and spark_save. The functions run with a fixed empty search path and determine the owner exclusively from auth.uid(). A private row contains one complete JSON array and a random revision. A mismatched revision rejects the whole change. No cloud failure falls back to local data.

The document design keeps imports and attachments atomic. It transfers the entire array per save and is intended for small personal workspaces. Reload to refresh across devices. Keep public sign-ups and anonymous sign-ins disabled. Administrators create confirmed accounts. See section 9 for remaining verification.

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

## 8. Proposed P2 — idea-to-reality enhancements (on hold)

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

### Verification completed

- [x] Verified the production release, signed-in import and persistence after reload as recorded in section 2.
- [x] Ran `npm test` against the production baseline. Asset version checks, legacy backup restoration and invalid batch rejection passed.
- [x] Local PGlite tests passed for anonymous denial, restricted direct table access, separate account workspaces, duplicate rejection and stale writes.

The [Pages workflow](../.github/workflows/pages.yml) runs `node --test` against the checked-in assets. The separate PGlite checks run through `npm test` locally. A successful Pages deployment alone does not establish database isolation.

### Remaining verification

- [ ] Use two independent test accounts to verify isolation against hosted Supabase.
- [ ] Verify a second device sees saved changes after reload and that a stale edit cannot overwrite a newer save.
- [ ] Check sign-out, session expiry and recovery after an interrupted save.
- [ ] Restore a synthetic backup with attachments in a fresh profile and compare IDs, timestamps, file contents and PRDs.

### P2 release gate
- [ ] Existing title-only, notes-only and PRD-heavy ideas remain editable.
- [ ] Next action, desired outcome and progress are optional, searchable and preserved across devices and backup transfers.
- [ ] Flexible stage transitions work; realizing and reopening preserve notes and result details.
- [ ] Archive/restore is non-destructive; active and realized review counts are correct.
- [ ] V2 backup includes new fields; V1 fixtures import without data loss; unsupported versions fail safely.
- [ ] Category changes stay within the selected space, and preserve unrelated ideas.
- [ ] Review thresholds are user-configured; no invented scoring or automatic AI changes.
