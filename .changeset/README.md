# Changesets

This monorepo uses [Changesets](https://github.com/changesets/changesets) for automated semantic versioning and changelog generation across the root `shared-browser-client-components` package and all publishable `@openwebclient/*` workspace packages under `packages/*`.

## Adding a Changeset

When a PR changes `shared-browser-client-components` or any publishable `@openwebclient/*` package, record a changeset before merging:

```bash
npx --yes @changesets/cli
```

Merging to `main` triggers `.github/workflows/release.yml`, which opens (or updates) a Release PR bumping package versions and `CHANGELOG.md` files. Merging that Release PR changes `package.json` or `packages/*/package.json` on `main`, which triggers `publish-packages.yml` to publish to npm; this merge is the human approval gate.
