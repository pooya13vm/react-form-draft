# Releasing

This package is intended to be released through GitHub Actions with npm trusted publishing and provenance enabled.

## One-Time Setup

### 1. Configure npm trusted publishing

In `npmjs.com` for the `react-form-draft` package:

1. Open `Package settings`.
2. Find `Trusted publishing`.
3. Select `GitHub Actions`.
4. Enter these exact values:

| Field | Value |
| --- | --- |
| Organization or user | `pooya13vm` |
| Repository | `react-form-draft` |
| Workflow filename | `publish.yml` |
| Environment name | `npm` |

Notes:

- The workflow filename must be exactly `publish.yml`.
- Enter only the filename, not `.github/workflows/publish.yml`.
- npm treats these fields as case-sensitive.

### 2. Restrict legacy publish paths

After trusted publishing is working:

1. In npm package settings, open `Publishing access`.
2. Set it to `Require two-factor authentication and disallow tokens`.
3. Revoke any old write-capable automation tokens that are no longer needed.

This keeps trusted publishing active while blocking the weaker token-based path.

### 3. Protect the GitHub environment

In GitHub repository settings:

1. Open `Settings` → `Environments`.
2. Create an environment named `npm`.
3. Add protection rules appropriate for the package:
   - required reviewers for releases
   - optionally branch/tag restrictions so only intended refs can deploy

The publish workflow already targets this environment, so GitHub environment protections can gate package publication.

### 4. Optional repository hardening

Recommended GitHub settings:

- enable tag protection or rulesets for release tags like `v*`
- enable immutable releases if available for your plan/org
- keep GitHub Actions enabled only for trusted workflows

## Release Flow

1. Update version in `package.json`.
2. Run local verification:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

3. Push the release commit.
4. Create a GitHub release with tag `v<package-version>`, for example `v0.1.1`.
5. Publish the GitHub release.

Publishing the release triggers [`.github/workflows/publish.yml`](/Users/pooya/Documents/npm packages/react-form-draft/.github/workflows/publish.yml), which:

- validates the tag against `package.json`
- installs dependencies with `npm ci`
- runs lint, typecheck, tests, and build
- inspects the publish tarball with `npm pack --dry-run`
- publishes with `npm publish --access public --provenance`

## Provenance Expectations

Per npm's trusted publishing documentation, provenance attestations are generated automatically when all of the following are true:

- the publish uses trusted publishing
- the repository is public
- the npm package is public

This repository also passes `--provenance` explicitly during `npm publish` to keep the intent obvious in the workflow.

## Troubleshooting

- If publish fails with authentication errors, re-check the npm trusted publisher fields exactly, especially `publish.yml`.
- If provenance does not appear on npm, confirm the repository is public.
- If the workflow is blocked before publish, review the `npm` GitHub environment protection rules.
