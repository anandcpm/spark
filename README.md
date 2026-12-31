# Spark by Anew
Ideas in motion.

[Open Spark](https://anandcpm.github.io/spark/) · [Deployments](https://github.com/anandcpm/spark/actions/workflows/pages.yml)

A browser-local idea-to-reality tracker. Capture a title in Personal, Work or Business, then add notes, Markdown PRDs, links and files as needed. Use the list or six-stage board to revisit ideas.

## Run locally

From the repository root, run this command and open http://127.0.0.1:8417/.

```sh
python3 -m http.server 8417 --bind 127.0.0.1 -d dist
```

No install or build is required. Use the same browser profile, host and port each time. Data lives in localStorage under `spark-ideas-v1`. Each origin has separate storage. There is no account sync. Files are limited to 1 MiB each and count toward browser storage limits.

## Bring your ideas over

Use **Export ideas** on the original site and keep the JSON file private. Back up any local work too. Choose **Import backup** here and confirm the merge. Matching IDs are replaced. Other records remain. Check counts, drafts and attachments before clearing any browser data. Spark and Build v1 envelopes and bare arrays are supported. Markdown exports are for reading, not restoration.

## Development

The baseline comes from Sites revision `4fe306d` with an empty seed, no hosting identity and a generic profile. See [product requirements](docs/Spark-PRD.md) and [engineering spec](docs/Spark-Spec.md) for sanitized reference copies. See the [GitHub Pages release procedure](docs/Spark-Spec.md#6-p1--github-pages-release-procedure) before publishing. Pushes to main automatically publish the static app. The repository and site are public. Records remain browser-local.

Run with a recent Node.js version.

```sh
node --check dist/app.js
node --check dist/seed.js
node --check dist/backup.js
node --test
```
