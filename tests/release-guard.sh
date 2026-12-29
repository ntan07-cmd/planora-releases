#!/usr/bin/env bash
# Exercise the publication gate with fake CLI and tiny files. No remote calls.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp"/{tools,dist,desktop,bin}
cp "$root/tools/draft.sh" "$tmp/tools/"
cp "$root/desktop/"{channels,releases}.mjs "$tmp/desktop/"
cd "$tmp"
printf '{"version":"6.2.0"}' > package.json
cat > bin/gh <<'MOCK'
#!/bin/bash
case "$1 $2" in
 'api '*/commits/main) echo 'fixture';;
 'api '*/releases/latest) echo 'v6.1.0';;
 'release create') echo "$*" > ../captured;;
 *) exit 3;;
esac
MOCK
chmod +x bin/gh
export PATH="$tmp/bin:$PATH"
export GITHUB_REF=refs/heads/main GITHUB_ACTOR=ntan07-cmd GITHUB_TRIGGERING_ACTOR=ntan07-cmd GITHUB_SHA=fixture GITHUB_EVENT_NAME=workflow_dispatch GITHUB_REPOSITORY=ntan07-cmd/planora-releases PLANORA_CHANNEL=stable INTENT='DRAFT STABLE 6.2.0' PLANORA_BUILD=83
files(){
 (cd dist; for f in "$1-Mac-arm64.dmg" "$1-Windows-x64.exe" "$1-Windows-arm64.exe" Planora-Island.html; do echo "$f" > "$f"; done
 sha256sum "$1-Mac-arm64.dmg" "$1-Windows-x64.exe" "$1-Windows-arm64.exe" Planora-Island.html > SHA256SUMS.txt)
}
blocked(){
 if env "$@" bash tools/draft.sh >/dev/null 2>&1; then echo "Unexpected success $*"; exit 1; fi
 test ! -e captured
}
files Planora
blocked GITHUB_EVENT_NAME=push
blocked GITHUB_ACTOR=guest
blocked GITHUB_TRIGGERING_ACTOR=guest
blocked GITHUB_REF=refs/heads/beta
blocked INTENT=
blocked PLANORA_CHANNEL=dev
blocked GITHUB_SHA=stale
echo bad >>dist/Planora-Mac-arm64.dmg
blocked
files Planora
bash tools/draft.sh
grep -q 'release create v6.2.0 .* --draft ' captured
rm captured
files Planora-Beta
PLANORA_CHANNEL=beta INTENT='BETA 6.2.0' bash tools/draft.sh
grep -q 'release create v6.2.0-beta.83 .* --prerelease --latest=false ' captured
echo 'Release gates OK'
