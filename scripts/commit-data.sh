#!/usr/bin/env bash
# Publish THIS run's data changes on top of the latest main, without merge conflicts.
#
# Quote and full refreshes run in separate concurrency groups (so a 5-minute quote
# tick can never evict a queued full refresh), which means two runs can publish at
# nearly the same time. A `git pull --rebase` then conflicts on files both touched
# (quotes.json, manifest.json) and the whole cycle's data was lost. Instead:
#   1. record exactly which public/data files this run changed vs. its checkout;
#   2. reset onto the latest origin/main and re-apply only those files
#      (last writer wins per file; files this run didn't touch keep upstream content);
#   3. rebuild the derived manifest and validate the complete publication;
#   4. commit and push, retrying with backoff if another run pushed first.
# Never force-pushes. Usage: scripts/commit-data.sh <mode>   (writes changed=true|false
# to $GITHUB_OUTPUT when set).
set -euo pipefail

MODE="${1:?usage: commit-data.sh <mode>}"
OUTPUT="${GITHUB_OUTPUT:-/dev/null}"
DATA="public/data"
BASE="$(git rev-parse HEAD)"

git add -A "$DATA"
mapfile -t CHANGED < <(git diff --cached --name-only "$BASE" -- "$DATA")
if [ "${#CHANGED[@]}" -eq 0 ]; then
  echo "changed=false" >> "$OUTPUT"; echo "No data changes."; exit 0
fi

STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT
: > "$STAGE/.deleted"
for f in "${CHANGED[@]}"; do
  [ "$f" = "$DATA/manifest.json" ] && continue # derived; always rebuilt
  if [ -e "$f" ]; then mkdir -p "$STAGE/files/$(dirname "$f")"; cp "$f" "$STAGE/files/$f"
  else echo "$f" >> "$STAGE/.deleted"; fi
done

for attempt in 1 2 3 4; do
  git fetch --quiet --depth=1 origin main
  git reset --quiet --hard origin/main
  if [ -d "$STAGE/files" ]; then cp -R "$STAGE/files/." .; fi
  while IFS= read -r f; do [ -n "$f" ] && git rm -q --ignore-unmatch -- "$f"; done < "$STAGE/.deleted"
  npm run --silent data:validate -- --manifest # rebuilds manifest.json, then validates all files
  git add -A "$DATA"
  if git diff --cached --quiet; then
    echo "changed=false" >> "$OUTPUT"; echo "Upstream already contains these data."; exit 0
  fi
  git commit --quiet -m "data: refresh ${MODE} $(date -u +%FT%TZ)"
  if git push --quiet origin HEAD:main; then
    echo "changed=true" >> "$OUTPUT"; echo "Published on attempt ${attempt}."; exit 0
  fi
  echo "Push rejected (attempt ${attempt}); another run published first. Retrying on the new main." >&2
  sleep $((attempt * 10))
done
echo "::error::Could not publish data after 4 attempts." >&2
exit 1
