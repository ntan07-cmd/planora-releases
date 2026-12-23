#!/bin/bash
# Called only by the owner-gated manual Actions job. Stable always stops at draft.
set -euo pipefail
cd "$(dirname "$0")/.."
repo=ntan07-cmd/planora-releases
test "$GITHUB_REPOSITORY" = "$repo"
test "$GITHUB_EVENT_NAME" = workflow_dispatch
test "$GITHUB_REF" = refs/heads/main
test "$GITHUB_ACTOR" = ntan07-cmd
test "$GITHUB_TRIGGERING_ACTOR" = ntan07-cmd
test "$(gh api "repos/$repo/commits/main" --jq .sha)" = "$GITHUB_SHA"
version=$(node -p "require('./package.json').version")
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
case "$PLANORA_CHANNEL" in
 stable)
  test "$INTENT" = "DRAFT STABLE $version" || { echo 'Sai xác nhận Stable'; exit 1; }
  tag="v$version"; prefix=Planora
  flags=(--draft)
  latest=$(gh api "repos/$repo/releases/latest" --jq .tag_name)
  node --input-type=module -e 'import {newer} from "./desktop/releases.mjs"; if(!newer(process.argv[1],process.argv[2]))process.exit(1)' "$version" "${latest#v}"
  ;;
 beta)
  test "$INTENT" = "BETA $version" || { echo 'Sai xác nhận Beta'; exit 1; }
  tag="v$version-beta.$PLANORA_BUILD"; prefix=Planora-Beta
  flags=(--prerelease --latest=false)
  ;;
 *) exit 2 ;;
esac
cd dist
sha256sum -c SHA256SUMS.txt
files=("$prefix-Mac-arm64.dmg" "$prefix-Windows-x64.exe" "$prefix-Windows-arm64.exe" Planora-Island.html)
diff -u SHA256SUMS.txt <(sha256sum "${files[@]}")
gh release create "$tag" --repo "$repo" --target "$GITHUB_SHA" "${flags[@]}" \
 --title "$prefix $tag" --notes "Hãy sao lưu trước khi nâng cấp. Xem hướng dẫn trong README. Bộ cài chưa ký chứng thư nhà phát hành." \
 "${files[@]}" SHA256SUMS.txt
