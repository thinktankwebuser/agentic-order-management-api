#!/usr/bin/env bash
# Run only from the trusted workflow checkout, after environment approval.
set -euo pipefail

[[ "$CANDIDATE_SHA" =~ ^[0-9a-f]{40}$ ]]
[[ "$IMAGE_DIGEST" =~ ^sha256:[0-9a-f]{64}$ ]]
[[ "$DEPLOY_IMAGE" =~ ^[a-z0-9-]+/[a-z0-9-]+$ ]]
[[ "$DEPLOY_HOST" =~ ^[a-zA-Z0-9][a-zA-Z0-9.-]*$ ]]
image="ghcr.io/$DEPLOY_IMAGE"
version="$CANDIDATE_SHA-${IMAGE_DIGEST#sha256:}"
target="deploy@$DEPLOY_HOST"
marker='.kamal/order-api-verified'
previous_sha=''
previous_digest=''
tunnel_pid=''

# Callers construct the remote shell command from validated identifiers; expansion
# of those identifiers on the runner is intentional, shell substitutions are escaped.
# shellcheck disable=SC2029
remote() { ssh "$target" "$@"; }
report() { printf '%s\n' "$*" | tee -a "${GITHUB_STEP_SUMMARY:-/dev/null}"; }
cleanup() {
  if [[ -n "$tunnel_pid" ]]; then kill "$tunnel_pid" 2>/dev/null || true; fi
  kamal registry logout --skip-local >/dev/null 2>&1 || true
}
trap cleanup EXIT

# No pruning: the last HTTP-verified image/container must remain available.
previous=$(remote "if test -f $marker; then cat $marker; fi")
if [[ -n "$previous" ]]; then
  read -r previous_sha previous_digest <<< "$previous"
  [[ "$previous_sha" =~ ^[0-9a-f]{40}$ ]]
  [[ "$previous_digest" =~ ^sha256:[0-9a-f]{64}$ ]]
fi

verify_image() {
  local sha=$1 digest=$2 running=$3
  local release="$sha-${digest#sha256:}"
  # Compare the container's actual image ID against the digest, not a mutable tag.
  remote "test \"\$(docker inspect -f '{{.Image}}' order-api-web-$release)\" = \"\$(docker image inspect -f '{{.Id}}' $image@$digest)\" && test \"\$(docker inspect -f '{{index .Config.Labels \"org.opencontainers.image.revision\"}}' order-api-web-$release)\" = '$sha'" || return 1
  if [[ "$running" == yes ]]; then
    remote "test \"\$(docker inspect -f '{{.State.Running}}' order-api-web-$release)\" = true && test \"\$(docker ps -q --filter label=service=order-api | wc -l)\" -eq 1"
  fi
}

if [[ -n "$previous_sha" ]]; then
  verify_image "$previous_sha" "$previous_digest" yes
else
  # A missing marker on an existing installation is not permission to replace it.
  remote "test -z \"\$(docker ps -aq --filter label=service=order-api)\""
fi

report "Candidate: $CANDIDATE_SHA ($IMAGE_DIGEST); trusted workflow/tests: $TRUSTED_SHA"
report "Last verified release: ${previous_sha:-none (bootstrap)} ${previous_digest:-}"
kamal registry login --skip-local
remote "docker pull $image@$IMAGE_DIGEST && docker tag $image@$IMAGE_DIGEST $image:$version"
kamal proxy boot --version "$version"
# Fail closed if an existing proxy was provisioned with public bindings.
remote "docker inspect kamal-proxy" | jq -e '.[0].HostConfig.PortBindings | length > 0 and all(.[]; all(.[]; .HostIp == "127.0.0.1"))' >/dev/null
ssh -N -L 127.0.0.1:3108:127.0.0.1:80 -o ExitOnForwardFailure=yes "$target" &
tunnel_pid=$!
# Readiness only; never retry the deployment, smoke assertions or rollback.
for ((attempt=0; attempt<20; attempt++)); do
  if curl --silent --max-time 1 http://127.0.0.1:3108/health >/dev/null; then break; fi
  kill -0 "$tunnel_pid"
  sleep 1
done

smoke() {
  # The trusted HTTP client does not need SSH/registry/Actions credentials.
  env -i PATH="$PATH" SMOKE_URL=http://127.0.0.1:3108 node .github/scripts/deployment-smoke.ts
}

# Explicit returns matter: Bash disables errexit inside a conditional function.
candidate() {
  kamal app boot --version "$version" || return 1
  verify_image "$CANDIDATE_SHA" "$IMAGE_DIGEST" yes || return 1
  smoke || return 1
}
if candidate; then
  # Atomically promote only after independent HTTP verification.
  remote "mkdir -p .kamal && printf '%s %s\n' '$CANDIDATE_SHA' '$IMAGE_DIGEST' > $marker.tmp && mv $marker.tmp $marker"
  report 'Candidate verified and recorded as last known-good. No rollback needed.'
else
  report 'Candidate failed. It has NOT been promoted.'
  if [[ -z "$previous_sha" ]]; then
    report 'Bootstrap failed: no verified release exists. Human recovery required.'
    exit 1
  fi
  report "Attempting exactly one rollback to $previous_sha ($previous_digest)."
  verify_image "$previous_sha" "$previous_digest" no
  kamal rollback "$previous_sha-${previous_digest#sha256:}"
  verify_image "$previous_sha" "$previous_digest" yes
  smoke
  report 'Rollback and recovery smoke passed. Candidate deployment remains failed.'
  exit 1
fi
