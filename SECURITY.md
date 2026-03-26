# Security

## Release And Publish Model

`react-form-draft` is intended to be published to npm from GitHub Actions using npm trusted publishing.

- Releases are published from [`.github/workflows/publish.yml`](.github/workflows/publish.yml).
- The workflow uses GitHub-hosted runners, `id-token: write`, and npm OpenID Connect trusted publishing instead of a long-lived npm publish token.
- The publish job is bound to the GitHub Actions environment `npm`, so repository environment protections can gate releases.
- The publish job runs `lint`, `typecheck`, `test`, `build`, and `npm pack --dry-run` before `npm publish`.
- The workflow publishes with provenance enabled. Under npm trusted publishing on GitHub Actions, npm also generates provenance attestations automatically for public repository publishes.
- Release setup details are documented in [`RELEASING.md`](./RELEASING.md).

## Maintainer Checklist

- Configure npm trusted publishing for this package with the exact workflow filename `publish.yml`.
- Enable npm account 2FA for writes.
- Prefer requiring 2FA for package publishing and settings changes.
- Keep runtime dependencies at zero unless there is a strong product need.
- Do not add `install`, `preinstall`, or `postinstall` scripts.
- Do not publish from personal laptops if the trusted workflow can be used instead.

## Reporting

If you find a security issue in the package itself, please report it privately to the maintainer before opening a public issue.
