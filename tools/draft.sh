#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
repo=ntan07-cmd/planora-releases
version=$(node -p "require('./package.json').version")
tag="v$version"
head=$(git rev-parse HEAD)
test -z "$(git status --porcelain --untracked-files=no)" || { echo 'Hãy commit các chỉnh sửa trước.'; exit 1; }
test "$(gh api "repos/$repo/commits/main" --jq .sha)" = "$head" || { echo 'Mã trên máy và main khác nhau.'; exit 1; }
cp Planora-Island.html dist/
cd dist
files=(Planora-Mac-arm64.dmg Planora-Windows-x64.exe Planora-Windows-arm64.exe)
for f in "${files[@]}"; do
  test -s "$f"
  test "$(shasum -a 256 "$f" | cut -d ' ' -f1)" = "$(cut -d ' ' -f1 "$f.sha256")" || exit 1
done
shasum -a 256 "${files[@]}" Planora-Island.html > SHA256SUMS.txt
gh release create "$tag" --repo "$repo" --target "$head" --draft --title "Planora $version · macOS và Windows" --notes "Xem hướng dẫn cài đặt trong README. Sao lưu trước khi nâng cấp." "${files[@]}" Planora-Island.html SHA256SUMS.txt
