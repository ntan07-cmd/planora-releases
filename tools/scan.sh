#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
exec > >(tee scan.log) 2>&1
case "$PLANORA_CHANNEL" in
  stable) prefix=Planora ;;
  beta) prefix=Planora-Beta ;;
  dev) prefix=Planora-Dev ;;
  *) exit 2 ;;
esac
mkdir -p "$RUNNER_TEMP/expanded"
expanded="$RUNNER_TEMP/expanded"
tool=$(command -v 7zz || command -v 7z)
cp Planora-Island.html dist/
cd dist
files=("$prefix-Mac-arm64.dmg" "$prefix-Windows-x64.exe" "$prefix-Windows-arm64.exe")
for file in "${files[@]}"; do
  test -s "$file"
  test "$(sha256sum "$file" | cut -d ' ' -f1)" = "$(cut -d ' ' -f1 "$file.sha256")"
  "$tool" x -y '-xr!Applications' "-o$expanded/$file" "$file" >/dev/null
  test -n "$(find "$expanded/$file" -type f -path '*/resources/app/desktop/main.mjs' -o -type f -path '*/Resources/app/desktop/main.mjs' | head -1)"
done
find "$expanded" -type l -delete
sha256sum "${files[@]}" Planora-Island.html > SHA256SUMS.txt
sha256sum -c SHA256SUMS.txt
image=clamav/clamav:stable
docker pull "$image"
docker run --rm --network none --entrypoint clamscan \
  -v "$PWD:/bundles:ro" -v "$expanded:/expanded:ro" "$image" \
  --recursive --infected --fail-if-cvd-older-than=7 --max-filesize=512M --max-scansize=1800M \
  /bundles /expanded
echo "ClamAV completed for $PLANORA_CHANNEL at $GITHUB_SHA" >> "$GITHUB_STEP_SUMMARY"
