#!/usr/bin/env bash
#
# Usage: route.sh <diff-file>
#
# Prints the topic files to read for a unified diff, one per line, followed by
# a "# skipped:" line listing the topics that did not match. Each rule is
# "topic<TAB>path-regex<TAB>added-line-regex"; a topic matches when any changed
# path matches the path regex or any added/removed line matches the content
# regex. A "-" regex never matches.

set -euo pipefail

diff_file="${1:?diff file required}"
skill_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

paths="$(grep -E '^diff --git ' "${diff_file}" | sed -E 's#^diff --git a/(.*) b/.*#\1#')"
lines="$(grep -E '^[+-][^+-]' "${diff_file}" || true)"

matched=()
skipped=()

while IFS=$'\t' read -r topic path_re line_re; do
	[[ -z "${topic}" || "${topic}" == \#* ]] && continue

	hit=""

	if [[ "${path_re}" != "-" ]] && grep -qE "${path_re}" <<< "${paths}"; then
		hit=1
	elif [[ "${line_re}" != "-" ]] && grep -qE -- "${line_re}" <<< "${lines}"; then
		hit=1
	fi

	if [[ -n "${hit}" ]]; then
		matched+=("${topic}")
	else
		skipped+=("${topic}")
	fi
done < "${skill_dir}/routes.tsv"

echo "topics/review-process.md"

for topic in ${matched[@]+"${matched[@]}"}; do
	echo "${topic}"
done

echo "# skipped: ${skipped[*]+${skipped[*]}}"
