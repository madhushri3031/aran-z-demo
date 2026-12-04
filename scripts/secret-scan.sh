#!/bin/sh
# Secret scan before any push. Runs gitleaks (tools/gitleaks/gitleaks, gitignored) over the working
# tree and the git history, then a grep pass over every file git would commit.
# Expected fake values are allow-listed below; anything else is reported.
set -u
cd "$(dirname "$0")/.." || exit 2
GL=tools/gitleaks/gitleaks
status=0
mkdir -p qa/scan

files=$( (git ls-files; git ls-files --others --exclude-standard) | sort -u)

if [ -x "$GL" ]; then
  echo "== gitleaks $($GL version) : working tree (files git would commit)"
  tmp=$(mktemp -d)
  for f in $files; do mkdir -p "$tmp/$(dirname "$f")"; cp "$f" "$tmp/$f"; done
  $GL dir "$tmp" --no-banner --redact --report-format json --report-path qa/scan/gitleaks-tree.json || status=1
  rm -rf "$tmp"
  echo "== gitleaks : git history"
  if git rev-parse --verify -q HEAD >/dev/null; then
    $GL git . --no-banner --redact --report-format json --report-path qa/scan/gitleaks-history.json || status=1
  else
    echo "no commits yet: history is empty"
  fi
else
  echo "gitleaks not found at $GL: grep scan only"
fi

echo "== grep scan"
ALLOW='example\.com|123456789012|111122223333|0{8}-0{4}-0{4}-0{4}-0{12}|(192\.0\.2|198\.51\.100|203\.0\.113)\.[0-9]+|169\.254\.169\.254|127\.0\.0\.1|noreply@anthropic\.com'
check() { # label, regex
  hits=$(printf '%s\n' $files | grep -v -E '^scripts/secret-scan\.sh$' | xargs grep -nIE "$2" 2>/dev/null | grep -vE "$ALLOW" || true)
  if [ -n "$hits" ]; then echo "-- $1:"; echo "$hits" | head -20; status=1; else echo "ok  $1"; fi
}
check "email addresses" '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}'
# IPv4, with one exact exception: the CIDR 0.0.0.0/0 ("any address", used in finding text).
# The token is removed from a copy of each hit line, which is then tested again, so another
# address on the same line, a bare 0.0.0.0, or any other range is still reported.
IPV4='(^|[^0-9.])([0-9]{1,3}\.){3}[0-9]{1,3}([^0-9.]|$)'
ipv4_hits=$(printf '%s\n' $files | grep -v -E '^scripts/secret-scan\.sh$' | xargs grep -nIE "$IPV4" 2>/dev/null | grep -vE "$ALLOW" \
  | while IFS= read -r l; do
      rest=$(printf '%s\n' "$l" | sed -E 's#(^|[^0-9.])0\.0\.0\.0/0([^0-9]|$)#\1 \2#g')
      if printf '%s\n' "$rest" | grep -qE "$IPV4"; then printf '%s\n' "$l"; fi
    done || true)
if [ -n "$ipv4_hits" ]; then echo "-- IPv4 addresses:"; echo "$ipv4_hits" | head -20; status=1; else echo "ok  IPv4 addresses (exception: 0.0.0.0/0 only)"; fi
check "12-digit AWS account IDs" '(^|[^0-9])[0-9]{12}([^0-9]|$)'
check "AWS access keys" '(AKIA|ASIA)[A-Z0-9]{16}'
check "private keys" 'BEGIN [A-Z ]*PRIVATE KEY'
check "tokens and secrets" '(ghp_|gho_|github_pat_|xox[baprs]-|sk-[A-Za-z0-9]{20}|AIza[0-9A-Za-z_-]{30})'
check "secret-like assignments" '(password|passwd|secret|api[_-]?key|token)[\"'"'"' ]*[:=][\"'"'"' ]*[A-Za-z0-9/+_-]{12,}'
check "private hostnames" '\.(internal|corp|local|lan)([^A-Za-z0-9-]|$)'
exit $status
