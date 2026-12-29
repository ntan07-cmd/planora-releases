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
target=${1:-rollback}
if [[ $target != rollback ]]; then
  cp Planora-Island.html dist/
fi
cd dist
files=("$prefix-Mac-arm64.dmg" "$prefix-Windows-x64.exe" "$prefix-Windows-arm64.exe")
case "$target" in
 win32-x64) files=("${files[1]}") ;;
 win32-arm64) files=("${files[2]}") ;;
 darwin-arm64) files=("${files[0]}") ;;
 rollback|assemble) ;;
 *) exit 2 ;;
esac
for file in "${files[@]}"; do
  test -s "$file"
  test "$(sha256sum "$file" | cut -d ' ' -f1)" = "$(cut -d ' ' -f1 "$file.sha256")"
  if [[ "$target" == assemble ]]; then continue; fi
  "$tool" x -y '-xr!Applications' "-o$expanded/$file" "$file" >/dev/null
  mapfile -t mains < <(find "$expanded/$file" -type f -ipath '*/resources/app/desktop/main.mjs')
  test "${#mains[@]}" = 1
  # Legacy releases predate channel metadata. Rollback verifies GitHub digests instead.
  if [[ -n "${PLANORA_BUILD:-}" ]]; then node ../tools/verify-bundle.mjs "${mains[0]}" "$file"; fi
done
find "$expanded" -type l -delete
sha256sum "${files[@]}" Planora-Island.html > SHA256SUMS.txt
sha256sum -c SHA256SUMS.txt
if [[ "$target" == assemble ]]; then
  echo "All scanned installer hashes verified for $PLANORA_CHANNEL at $GITHUB_SHA" >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi
image=clamav/clamav:stable
docker pull "$image"
db=$(docker volume create)
trap 'docker volume rm "$db" >/dev/null' EXIT
docker run --rm -v "$db:/var/lib/clamav" --entrypoint freshclam "$image" --stdout
docker run --rm --network none -v "$db:/var/lib/clamav:ro" --entrypoint clamscan \
  -v "$PWD:/bundles:ro" -v "$expanded:/expanded:ro" "$image" \
  --recursive --infected --fail-if-cvd-older-than=7 --max-filesize=512M --max-scansize=1800M \
  --stdout /bundles /expanded | tee "$RUNNER_TEMP/clam-result.txt"
grep -Eq '^Known viruses: [1-9][0-9]*' "$RUNNER_TEMP/clam-result.txt"
grep -Eq '^Scanned files: [1-9][0-9]*' "$RUNNER_TEMP/clam-result.txt"
grep -Eq '^Infected files: 0$' "$RUNNER_TEMP/clam-result.txt"
if grep -Eq '^Total errors: [1-9]' "$RUNNER_TEMP/clam-result.txt"; then exit 1; fi
echo "ClamAV completed for $PLANORA_CHANNEL at $GITHUB_SHA" >> "$GITHUB_STEP_SUMMARY"
