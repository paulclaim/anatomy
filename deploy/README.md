# Static deployment

The `Deploy static site` workflow publishes pushes to `main` from this repository.
It can also be started manually for `main`. It installs the locked dependencies,
runs ESLint and the deployment protection tests, builds all locale pages with
`npm run build:static`, and streams an archive to a restricted SSH receiver.
The normal vinext and Next.js builds remain available.

Repository configuration:

| Setting | Kind | Purpose |
| --- | --- | --- |
| `SITE_URL` | Actions variable | HTTPS origin used to build canonical and social URLs |
| `DEPLOY_HOST` | Actions secret | Reachable SSH host |
| `DEPLOY_PORT` | Actions secret | SSH port |
| `DEPLOY_USER` | Actions secret | Dedicated, unprivileged deployment account |
| `DEPLOY_SSH_KEY` | Actions secret | Repository-specific private key |
| `DEPLOY_KNOWN_HOSTS` | Actions secret | Host key obtained through a trusted connection |

The server administrator installs `remote-deploy.py` outside the account's
writable directories and binds its command to the public key using
`restrict,command="..."` in `authorized_keys`. The account needs write access
only to this site's release parent directory and deployment state. It needs no
sudo access, shell commands, port forwarding, or access to other services.

The receiver reads a server-owned JSON configuration with `base_directory`,
`site_url`, and `health_url`. The deployment root must already have `releases/`,
`deploy-state/`, and a `current` symlink pointing to an initial working release.
The health URL must be a loopback-only HTTP listener serving the same `current`
directory with the production static routing rules. The public endpoint retains
its existing authentication and TLS configuration. No credential bypass is
added to the public site.

Archives contain a Git SHA, deployment metadata and a SHA-256 file manifest.
The receiver rejects unsafe archive paths, links, checksum mismatches, incomplete
locale/model files, and builds for a different origin. It locks deployment,
extracts a new immutable release, atomically switches `current`, and checks the
version plus English/Chinese pages over HTTP. A failed check switches back to the
previous release and fails the workflow. A failed commit can be retried; a new
build gets its own release directory. Old releases and data outside the release
directory are preserved.

Workflow runs are serialized. Before publishing, the workflow checks the current
remote `main` SHA and skips an obsolete run. Actions are pinned to full commit
SHAs and production credentials are only used in this repository's `main` job.
Changes to the installed receiver require an administrator update; CI cannot
replace its own security boundary.

For local checks, run `npm run test:deploy`. `npm test` still contains the original
starter skeleton checks and is not the deployment test command.
