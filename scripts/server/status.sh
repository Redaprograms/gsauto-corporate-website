#!/usr/bin/env bash
# Runs ON THE SERVER, for scripts/deploy.sh: prints the publish state as
# "waiting", "running <step>", "done" or "failed". "waiting" means a publish
# was requested after the last rebuild started (it will run next).
DATA=/srv/gsauto/data
status=$(cat "${DATA}/status.json" 2>/dev/null)
field() { printf '%s' "${status}" | sed -n "s/.*\"$1\":\"\([^\"]*\)\".*/\1/p"; }
started=$(date -d "$(field startedAt)" +%s 2>/dev/null || echo 0)
requested=$(stat -c %Y "${DATA}/rebuild-request" 2>/dev/null || echo 0)
if [ "${requested}" -gt "${started}" ]; then
  echo waiting
else
  echo "$(field state) $(field step)"
fi
