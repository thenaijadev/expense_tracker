#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Print the changelog of a tag in Markdown: the commits since the previous tag,
# grouped by their Conventional Commits type.
# Usage: scripts/release-notes.sh v1.2.0
set -euo pipefail

tag=${1:?usage: $0 <tag>}
previous=$(git describe --tags --abbrev=0 "$tag^" 2>/dev/null || true)
commits=$(git log --no-merges --reverse --format='%s (%h)' "${previous:+$previous..}$tag")

# section <title> <regular expression of the types>
section() {
  local lines
  lines=$(grep -E "^($2)(\([^)]*\))?!?: " <<<"$commits" | sed -E 's/^[a-z]+(\([^)]*\))?(!?): /- \2/; s/^- !/- **Breaking:** /') || return 0
  printf '## %s\n\n%s\n\n' "$1" "$lines"
}

section 'Added' 'feat'
section 'Fixed' 'fix'
section 'Documentation' 'docs'
section 'Tests, build and maintenance' 'test|build|ci|chore|refactor|perf|style'
other=$(grep -vE '^(feat|fix|docs|test|build|ci|chore|refactor|perf|style)(\([^)]*\))?!?: ' <<<"$commits" || true)
if [ -n "$other" ]; then printf '## Other changes\n\n%s\n\n' "$(sed 's/^/- /' <<<"$other")"; fi
if [ -n "$previous" ]; then echo "All changes: \`$previous\` to \`$tag\`"; fi
