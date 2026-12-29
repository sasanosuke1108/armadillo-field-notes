#!/usr/bin/env bash
set -euo pipefail
repo="repos/${GITHUB_REPOSITORY:?}"
site=$(gh api "$repo/pages")
url=$(jq -er '.html_url' <<<"$site")
branch=$(jq -er '.source.branch' <<<"$site")
folder=$(jq -er '.source.path' <<<"$site")
[[ "$branch" = "$GITHUB_REF_NAME" && "$folder" = "/docs" ]] || { echo '公開元を既定ブランチの /docs に設定してください。'; exit 1; }
head=$(git rev-parse HEAD)
expected=$(sha256sum docs/content/feed.json | cut -d' ' -f1)
live_digest() {
  curl --silent --fail --location --max-time 25 "${url%/}/content/feed.json?check=$head" | sha256sum | cut -d' ' -f1
}
if [[ "$(live_digest || true)" = "$expected" ]] && curl -fsSL "${url%/}/" | cmp -s - docs/index.html; then
  # Human edits to other public assets also need deployment.
  previous=$(gh api "$repo/pages/builds/latest" --jq '.commit' 2>/dev/null || true)
  if [[ -n "$previous" ]] && git diff --quiet "$previous" "$head" -- docs; then exit 0; fi
fi
# A push made with GITHUB_TOKEN does not automatically start a Pages build.
gh api --method POST "$repo/pages/builds" --silent
for ((i=0;i<40;i++)); do
  sleep 12
  if [[ "$(gh api "$repo/pages/builds/latest" --jq '.status+":"+.commit')" = "built:$head" && "$(live_digest || true)" = "$expected" ]]; then
    echo "$url"; exit 0
  fi
done
echo '公開内容を確認できませんでした。Actions から再実行できます。' >&2
exit 1
