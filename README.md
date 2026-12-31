# Spark by Anew

[Open Spark](https://anandcpm.github.io/spark/) · [Deployments](https://github.com/anandcpm/spark/actions/workflows/pages.yml)

Capture ideas in Personal, Work and Business, then develop them with notes, attachments and Markdown PRDs. This branch adds Supabase email/password login and one private workspace per account. GitHub Pages serves the public app. The live site changes only after merge and deployment.

## Development

Use Node 24. Run `npm ci`, `npm test` and `npm run build`. Serve with `python3 -m http.server 8417 --bind 127.0.0.1 -d dist` and open http://127.0.0.1:8417/. Edit src/app.js and src/cloud.js and commit the regenerated dist/app.js. The Pages workflow publishes the checked-in bundle. Database tests use isolated PGlite and never connect to production.

## Supabase setup

Use a dedicated project, separate from Tandem. The checked-in configuration points to Spark. For a new environment run [database/setup.sql](database/setup.sql) in SQL Editor and replace only the public URL and publishable key in src/settings.js. Rebuild. Never commit passwords, service keys or backups. Configure email/password auth and create confirmed users under Authentication → Users. Spark requires admin-created accounts. Keep public sign-ups and anonymous sign-ins disabled in Sign In / Providers. Hiding signup controls alone does not restrict registration.

## Migration

Export JSON from the original site before switching. Sign in to the target account. **Copy browser ideas** copies same-origin legacy records after confirmation, skips matching IDs and keeps the originals. For another origin use **Import backup** and confirm replacement of matching IDs. Check counts, drafts and attachments before clearing anything. Browser copies remain accessible to other users of that browser profile.

Reload to see writes from another device. If another session saved first, copy pending edits, reload and reapply them. Keep periodic JSON backups private. The current design sends the whole workspace including attachments on each save, so keep files small (1 MiB per file).

See the [engineering spec](docs/Spark-Spec.md) for release and privacy details.
