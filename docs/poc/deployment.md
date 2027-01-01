# POC 4 — supervised deployment and rollback foundation

Deployment was exercised under separate approval and is disabled again. This document and the manual workflow do not authorize
provisioning, hosting charges, credential creation or deployment. There is no push
deployment, schedule, agent session or automatic merge. A later maintainer approval
must authorize provisioning and each initial experiment.

## Architecture and boundaries

The existing ARM64 Ubuntu 24.04 LTS Hetzner VM uses Docker, Kamal 2.13.0,
GHCR and GitHub Actions. Reuse its approximately 4 GiB RAM and existing disk;
no additional server, plan upgrade or hosting purchase is authorized.
No AWS, database, load balancer, deployment dashboard or new orchestration layer.
Build on the runner rather than the small VM. A single serving API instance uses
synthetic orders only. Restart/replacement/rollback loses in-memory orders; rollback
restores software, not data. No persistence or production availability is claimed.

`Deploy Non-production` is manual, main-only and disabled unless repository variable
`POC4_DEPLOY_ENABLED` is exactly `true`. Its release choice is either the dispatched
main commit or the existing, closed POC 2 defective control at
`b20eb3f25f136331d0f8926b8f2564f808326029` ([PR #21](https://github.com/thinktankwebuser/agentic-order-management-api/pull/21)).
There is no arbitrary revision input. A successful GitHub Actions `verify` check on
that exact candidate is required. GitHub main's dispatched workflow, Dockerfile,
Kamal configuration and HTTP smoke assertions remain trusted; the control's own
deployment files are not used. The control intentionally preserves response-only
cancellation while failing the persisted-state assertion.

The build job has GHCR write permission, no SSH secret and no protected deployment
environment. Candidate scripts run inside Docker build, without registry-token or
SSH secret mounts; no candidate npm scripts run directly on the runner. Buildx
publishes a single-platform ARM64 image tagged by commit and returns its immutable
manifest digest. Build and container-validation jobs use native `ubuntu-24.04-arm`
GitHub-hosted runners, with `linux/arm64` and Kamal `arch: arm64`. No emulation,
multi-architecture build or existing self-hosted runner is used.
Base image tags and Kamal's transitive gem dependencies are not fully reproducible;
the resulting image digest identifies the actual deployed artifact, including them.

The separate deployment job checks out only the trusted main revision and requires
human approval in `poc4-nonproduction`. Only this job receives the dedicated SSH key.
Its GitHub token has contents/package read permission; no assessment, Copilot or
assignment credential is used. The runtime container is non-root, receives no
credentials and is not given the Docker socket. Docker administration through SSH
is root-equivalent; this is trusted maintainer-approved code, not hostile-code isolation.

Kamal uses strict SSH host verification, no agent forwarding, loopback-only proxy
bindings and `/health` routing checks. Provider firewall rules also block application
ports. HTTP smoke runs through an authenticated SSH tunnel to that proxy, outside
the application container and without inherited credentials. It creates unique
synthetic data, verifies read/list behavior and checks persisted cancellation using
the POC 2 regression. It does not require an empty store or expose a public API.

## Release and recovery behavior

1. Read the host's `.kamal/order-api-verified` record (commit and digest). If present,
   require its container to be running with that actual image and revision label.
   A missing record is accepted only on an installation with no API containers.
2. Pull the candidate by digest, tag it locally with commit plus full digest, and
   boot the proxy and app with native Kamal commands. Compare the running container's
   image ID and OCI revision label with the requested digest/commit; require one
   running API container. Then execute independent HTTP assertions through the proxy.
3. Only success atomically replaces the verified-release record. Do not prune images
   or containers automatically. The next deployment's previous record is therefore
   the last independently verified release, not simply the previous attempt.
4. Failed app boot, identity verification or smoke triggers **one** native
   `kamal rollback` to that recorded version. Verify the restored image and revision,
   and run smoke again with fresh synthetic data. Keep the workflow failed even when
   recovery succeeds. Never promote the failed candidate or retry a failed rollback.

The first bootstrap has no verified rollback target: failure stays failed and needs
human recovery. SSH, image pull, proxy configuration or prior-release validation
failures before app boot stop without replacing the app. Run cancellation, runner
loss or timeout can interrupt recovery; inspect the server before any new dispatch.
Workflow concurrency serializes this repository's runs; Kamal's native locks protect
individual changes. Do not deploy manually or prune out of band during an experiment.
The host record is operational state protected by the deployment SSH boundary, not
a separate signed audit store. Actions logs/summary retain candidate, trusted SHA,
digest, prior release and recovery result. The supervised baseline and rollback were demonstrated; see the results below.

## Provisioning and configuration — later, separately authorized

These are the setup steps for the existing server. Account, Docker and protected
GitHub environment preparation were separately authorized; deployment remains a
separate approval. Inspect existing configuration and skip completed steps rather
than replacing credentials or changing shared workloads.

1. Reuse the authorized existing ARM64 Ubuntu 24.04 LTS server; do not provision
   another VM or modify its six `pure-innovation` runner services or workspaces.
   Inspect capacity, Docker and firewall configuration before changes. Allow inbound
   TCP 22 only; keep TCP 80, 443 and 3000 closed on IPv4 and IPv6. GitHub-hosted
   runners have changing addresses, so SSH may need Internet reachability with
   key-only access; do not add automatic firewall mutation. Verify provider firewall
   protection separately. Permit outbound DNS, HTTPS and image pulls. Record its IPv4
   address as `SERVER_IP`. Do not delete existing files to make room.
2. On your workstation, generate a dedicated CI deployment key, never a personal key:

   ```sh
   ssh-keygen -t ed25519 -f ~/.ssh/order-api-poc4 -C order-api-poc4-actions -N ''
   cat ~/.ssh/order-api-poc4.pub
   ```

3. Through the provider console or administrator SSH session, install Docker and a
   dedicated account. Paste only the **public** key into the indicated file:

   ```sh
   apt-get update
   apt-get install -y docker.io
   systemctl enable --now docker
   adduser --disabled-password --gecos '' deploy
   usermod -aG docker deploy
   install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
   printf '%s\n' 'PASTE_DEDICATED_PUBLIC_KEY' > /home/deploy/.ssh/authorized_keys
   chown deploy:deploy /home/deploy/.ssh/authorized_keys
   chmod 600 /home/deploy/.ssh/authorized_keys
   printf 'PasswordAuthentication no\nKbdInteractiveAuthentication no\n' > /etc/ssh/sshd_config.d/00-poc4-key-only.conf
   sshd -t && systemctl reload ssh
   docker version
   ```

   Keep console access until key login is verified. Docker group membership grants
   host administration; never share this key with Copilot or put it in repository
   secrets available to other jobs. Apply normal OS security updates and monitor
   disk usage. Do not run `kamal setup` or boot an app manually: the first protected
   deployment establishes the initial verified record.

4. In the provider console (trusted channel), run
   `cat /etc/ssh/ssh_host_ed25519_key.pub`. Construct the known-hosts entry as
   `SERVER_IP ssh-ed25519 BASE64_PUBLIC_HOST_KEY`. Compare its fingerprint with
   `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` on that console. Do not trust an
   unverified `ssh-keyscan` result. On the workstation verify
   `ssh -i ~/.ssh/order-api-poc4 deploy@SERVER_IP docker version` with that same
   fingerprint. Check the provider firewall has no public HTTP allowance.
5. GitHub repository → **Settings → Environments → New environment**:
   `poc4-nonproduction`. Add the maintainer as a required reviewer; prevent
   self-review when a different maintainer will dispatch, and disable administrator
   bypass if available. For this single-maintainer POC, self-review must remain
   possible if that same maintainer dispatches; approval is still a separate explicit
   UI action. Restrict deployment branches to selected branch `main`. Verify saved
   protection rules before enabling anything. Keep human merge and auto-merge settings.
6. Under that **environment** add:

   | Type     | Name               | Value                                                         |
   | -------- | ------------------ | ------------------------------------------------------------- |
   | Variable | `POC4_HOST`        | The VM IPv4 address, without URL, port or username            |
   | Secret   | `POC4_SSH_KEY`     | Entire dedicated private key, including BEGIN/END lines       |
   | Secret   | `POC4_KNOWN_HOSTS` | Verified `SERVER_IP ssh-ed25519 BASE64_PUBLIC_HOST_KEY` entry |

   No registry PAT is needed. The build uses its job-scoped `GITHUB_TOKEN` to publish
   GHCR and the deploy job uses its own read-only token to pull. The first GHCR
   publication is authorized execution, not part of this PR. For an existing package,
   package settings → Manage Actions access must grant this repository write access;
   retain inherited access for a newly created repository-linked package. No change
   to default workflow permissions or PR approval permissions is required.

7. Repository → **Settings → Secrets and variables → Actions → Variables**: create
   `POC4_DEPLOY_ENABLED=false`. Do not set it true until separate execution approval,
   saved environment protection, credential metadata and spending checks are complete.
   Actions/hosting usage is not AI credit usage. Confirm included Actions capacity and
   blocked paid overage separately; the VM still incurs its approved hosting charge.

## Shared-server capacity

The read-only 2026-12-31 check found ARM64, approximately 6.56 GiB free disk (82%
used) and 2.70 GiB available memory, no swap, and no Docker images or containers.
All six existing runner services remained active. No image was pulled on the server.
Builds happen on GitHub-hosted runners, not this shared host.

For the two-release experiment, provisionally reserve 1.5 GiB disk for two runtime
images, Kamal proxy, pull/unpack overhead and small container logs, plus 512 MiB
memory for the API/proxy and transient replacement. These are conservative planning
allowances, not measured production peaks or enforced limits. Configuration CI
reports the actual ARM64 application image size and one post-smoke memory sample;
proxy overhead and concurrent runner peaks remain unmeasured. Current headroom
exceeds these allowances, leaving approximately 5 GiB disk and 2.2 GiB available
memory. Recheck immediately before deployment and stop if shared workload growth
consumes that reserve. Retained releases/logs accumulate because pruning is disabled;
this is a bounded experiment, not a long-term capacity plan. No cleanup, runner
changes, swap or additional storage is authorized.

## First controlled demonstration — separately approved

1. Merge the foundation through human review and required Verify. Review provisioning
   and spending, configure the VM/environment as above, then approve initial execution.
2. Set the gate true. Actions → **Deploy Non-production → Run workflow**, branch
   `main`, release `main`. Review exact candidate SHA, digest and workflow SHA before
   approving the protected environment. Require smoke success and the verified record.
3. Authorize one control deployment. Dispatch the same workflow on main with release
   `cancellation-control`. This builds the closed POC 2 control using trusted current
   deployment files. Do not reopen or merge PR #21. Review the exact control/digest
   before environment approval. `/health` should pass; persisted cancellation must
   fail; one rollback must restore the recorded main image and pass recovery smoke.
   The Actions conclusion must remain failure, documenting successful recovery.
4. Set `POC4_DEPLOY_ENABLED=false`. Record both run URLs, SHAs, digests, smoke output,
   rollback result, wall time, human interventions and actual hosting/Actions cost
   where available. Verify public ports remain closed and the restored revision is
   running. Rebuilds may have different digests even for the same commit. Never infer
   durability or production readiness from this experiment.

## Verification and references

`npm ci && npm run verify` includes real HTTP smoke tests against the API, rejection
of the response-only cancellation control, and deterministic command-stub tests of
promotion, one-shot rollback, failure and bootstrap behavior. `Deployment Configuration`
CI validates Kamal configuration, builds the actual native ARM64 Docker image,
asserts image/runtime architecture and runs HTTP smoke
against it without SSH, GHCR publication or deployment credentials. These checks do
not prove remote SSH, registry authorization, protected environment configuration or
live rollback; those were separately demonstrated in the supervised experiment below.

Foundation validation also ran the new smoke script against the exact PR #21 commit
in a temporary checkout: `/health` passed and persisted cancellation failed with
actual `PENDING` versus expected `CANCELLED`. This confirms the historical control
is still a useful smoke-test negative case, without changing application files.

Reuse C17's [reference practices](capability-matrix.md): revision-bound deployment
and runtime readback from [Archon's deployment flow](https://github.com/coleam00/ai-software-factory),
and external validation from [StrongDM](https://factory.strongdm.ai/), together with
our existing POC 2 cancellation assertions. Follow native
[Kamal application commands](https://kamal-deploy.org/docs/commands/app/),
[rollback](https://kamal-deploy.org/docs/commands/rollback/),
[proxy configuration](https://kamal-deploy.org/docs/configuration/proxy/), and
[GitHub deployment environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments).
No full reference orchestrator is adopted.

## Supervised experiment results

The [baseline run 52931407637](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/52931407637)
succeeded using trusted main `d391c7f55f7911b47ed2f81644f4a9c82c0fe766`:
34-second build and 70-second deployment job. The verified image was
`sha256:d994331ed835b187b36a8705e4a65d35b37f86e4ab477a20a0b6f1b01e899a95`.

The [control run 52933236069](https://github.com/thinktankwebuser/agentic-order-management-api/actions/runs/52933236069)
used the same trusted deployment revision and the existing defective PR #21 candidate.
Its 27-second build succeeded. The 58-second deployment job booted the candidate,
failed persisted-cancellation smoke, attempted exactly one rollback at
2026-12-31 08:45:11 UTC, and reported successful rollback/recovery smoke at 08:45:22.
The restored target was the baseline revision/digest above. The workflow correctly
remained failed; SSH credential cleanup passed. Each dispatch required maintainer
authorization and environment approval. No automatic retry was used.

This closeout rechecked the run metadata and recovery logs, not the current server.
Deployment is disabled. Later POC 5 features were not deployed by these runs.
This demonstrates software recovery with synthetic data, not data durability or
production availability; see the [critical closeout assessment](project-closeout.md).

The prior read-only capacity record (2026-12-31 23:29 UTC), preserved in the
maintainer's local milestone notes, reported 9.36 GiB free (74% used), a healthy
baseline API and six active runner services after separately delegated cleanup.
An earlier disk-exhaustion investigation identified approximately 4.72 GiB of
additional runner-local Python installations; the deletion inventory was unavailable.
Historical runner OOM events limit peak-capacity claims. These are dated observations,
not a fresh server check or certification of the cleanup actions.
