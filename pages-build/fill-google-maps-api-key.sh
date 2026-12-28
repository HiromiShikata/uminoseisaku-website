#!/usr/bin/env bash
set -euo pipefail

site_directory=${1:?}
placeholder=__GOOGLE_MAPS_API_KEY__

if [[ -z ${GOOGLE_MAPS_API_KEY:-} ]]; then
  printf '%s\n' 'GOOGLE_MAPS_API_KEY is unset or empty' >&2
  exit 1
fi

perl -0pi -e 's/\Q__GOOGLE_MAPS_API_KEY__\E/$ENV{GOOGLE_MAPS_API_KEY}/g' "$site_directory/about.html"

if grep -R -a -F -l -- "$placeholder" "$site_directory" >/dev/null; then
  printf '%s\n' 'Google Maps API key placeholder remains in the site' >&2
  exit 1
fi
