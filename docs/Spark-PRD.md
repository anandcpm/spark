# Spark — Lean PRD

**Spark by Anew — Ideas in motion.**

| | |
|---|---|
| Product category | Idea-to-reality tracker |
| Portfolio | Anew — Everyday life, reimagined. |
| Version | 1.2 · December 30, 2026 |
| Status | Working hosted MVP; next release proposed |

## 1. Vision

Spark is a personal workspace for moving ideas from inspiration to realization across Personal, Work and Business. Capture a thought in seconds, explore its potential, shape it into an actionable plan, and track whether it becomes reality.

**Tandem manages things to do. Spark manages things to create.**

Spark is not just an idea repository, nor a replacement for a task manager. It connects the original idea to intent, decisions, execution progress and eventual outcomes. Not every idea has to be pursued.

## 2. Problem and audience

Ideas scatter across conversations, notes and documents. Even when captured, they often stall because the next decision, action or outcome is unclear. Product ideas may require a lean PRD; personal and business ideas may need only a short note and next step.

Primary user: A product-minded technologist and builder. Future audience: individuals managing creative, professional or entrepreneurial ideas. Collaboration is not required for the MVP.

## 3. Experience and lifecycle

| Stage | What the user does |
|---|---|
| Captured | Save the idea before it is forgotten. |
| Exploring | Clarify the problem, potential value and whether to pursue it. |
| Drafting | Shape the idea into a plan, lean PRD or specification. |
| Ready | Decide what to build and identify the next meaningful action. |
| Executing | Link implementation work, note progress and review outcomes. |
| Realized | Record what became reality and what was learned. |

Stages are flexible, not mandatory gates. A user can move backward or skip stages. Pausing or archiving ideas is a proposed enhancement, not a requirement to execute every idea.

## 4. Current MVP and requirements

The hosted prototype at https://[private-host] was originally named Spark and later renamed Build. Spark is now the approved product name; the live prototype still displays Build until a separate rebrand is deployed. No implementation or deployment changes are made by this PRD revision.

| Capability | Requirement / acceptance |
|---|---|
| Spaces | Personal, Work and Business; categories such as Work / Research. All Ideas aggregates spaces, and navigation counts reflect saved records. |
| Capture and edit | Title is the only required user input; optional vision, notes, category, tags, links, priority and stage. Save updates list/counts; delete requires confirmation. |
| Progress | Six lifecycle stages; list and board reflect changes; Realized view filters finished ideas. |
| Focus and discovery | Stars, Low/Normal/High priority, search across content and PRDs, stage filters, sorting and grouped views; switching views preserves filters. |
| Lean PRDs | Insert optional Markdown template, edit and export per idea. Keep the original thought alongside evolving requirements. |
| Resources | Add HTTP(S) links and small attachments (1 MB per file in current MVP); open/download/remove them. |
| Portability | Markdown export and full JSON backup, including attachments; validated import merges by ID with confirmation. Invalid input cannot overwrite data. |
| Persistence | Same-origin browser storage survives reload and rebranding; initial records only seeded when no stored records exist. |

Design: familiar Tandem-inspired sidebar, pastel space cards, clean grouped lists, blue primary actions and responsive layout. Capture first, structure later; avoid unnecessary fields.

## 5. Next release — proposed

- **Momentum:** Optional next action, desired outcome, progress update and links to execution artifacts (e.g., GitHub, Tandem, specs); show these in a simple idea detail view. No duplicate task backlog.
- **Realization:** Record what shipped or changed, links to the result, completion date and lessons learned. Show a lightweight review of active, stalled and realized ideas; define staleness with the user rather than imposing a fixed scoring model.
- **Review:** Category management and optional archive; a weekly review experience that highlights ideas worth revisiting, without requiring all ideas to move forward.
- **Reliable data:** Private authenticated cross-device persistence, localStorage migration, safe attachment storage, robust backup/restore, and regression tests. Supabase is proposed for consistency with Tandem; confirm architecture and hosting before implementing.

Acceptance: an idea can move from capture to realization with the initial context preserved, an optional next action visible, and a record of the realized outcome. Users can choose to defer ideas. Migration preserves all existing data, and authenticated users cannot access one another's records.

## 6. Success measures (proposed; not measured)

- Capture a title-only idea in under 15 seconds; retrieve a known idea in under 10 seconds.
- 100% record and PRD preservation through backup/restore and migration.
- During weekly reviews, evaluate meaningful movement: ideas clarified, advanced, deferred or realized; avoid rewarding idea volume alone.
- For the next release, verify cross-device sync, isolation and restore before adoption.

## 7. Scope and guardrails

Current data is browser-local, not automatically synced or backed up; clearing site data can erase changes, and storage quota limits attachments. Export JSON before migration. Preserve existing origin and storage key until migration is explicitly planned.

Private records omitted from this repository copy. Preserve all original records during migration.

Do not expose those records or embedded PRDs in public source, demo data, or static bundles. No mandatory collaboration, task-management duplication, telemetry or workflow automation. Future AI-assisted refinement, PRD generation, version history and MCP capture are exploratory; user consent and editable previews are required for AI changes.

## 8. Codex handoff

Keep the existing baseline and preserve user data. First restore the Spark product name, use the tagline “Ideas in motion.” and product category “Idea-to-reality tracker,” and preserve the existing origin and legacy storage key, then prioritize secure persistence and the proposed idea-to-reality enhancements. See Build-Spec.md for the existing technical baseline and migration checklist; it has not yet been revised for these new requirements.

Spark is part of **Anew**, the parent brand; Spark retains its own identity and roadmap. The product may carry the signature “by Anew.”
