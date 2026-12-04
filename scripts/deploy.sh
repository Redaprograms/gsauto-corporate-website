#!/usr/bin/env bash
# Publish a CODE update (texts, design, features) to the GSAUTO server, from
# a computer with the server key: copy the project, then rebuild on the
# server. Run it from VS Code (Terminal > Run Task… > "Website: publish code
# to the server") or with `npm run deploy`.
#
# Cars, stores and photos are NOT sent: the server keeps its own, edited on
# the admin page (/admin). Private files never leave this computer either
# (stock lists, original photos, .env files).
set -euo pipefail

SERVER="${GSAUTO_SERVER:-ubuntu@43.161.206.169}"
KEY="${GSAUTO_KEY:-${HOME}/.ssh/gsauto_server}"
APP=/srv/gsauto/app
SSH=(ssh -i "${KEY}" -o IdentitiesOnly=yes -o ConnectTimeout=20)

cd "$(dirname "$0")/.."

echo "-> Copying the code to ${SERVER}"
rsync -az --delete \
  -e "${SSH[*]}" \
  --exclude '.git/' --exclude 'node_modules/' --exclude '.next/' \
  --exclude 'inventory/' --exclude '*.xlsx' --exclude '~$*' \
  --exclude '.env' --exclude '.env.*' --exclude '.claude/' \
  --exclude '.DS_Store' --exclude '*.tsbuildinfo' --exclude '车型图*/' \
  --exclude '/src/data/stock/cars.generated.ts' --exclude '/public/images/stock/' \
  --exclude '/src/data/stores.generated.ts' --exclude '/public/images/stores/' \
  --exclude '/src/data/content.generated.ts' --exclude '/public/images/news/' \
  --exclude '/public/images/lots/' --exclude '/public/images/products/' \
  --exclude '/src/data/company.generated.ts' --exclude '/public/images/company/' \
  ./ "${SERVER}:${APP}/"

echo "-> Rebuilding on the server (2-4 minutes, longer when many photos are new)"
# Same request as the admin page's: the server rebuilds (or rebuilds again
# after a rebuild already running). Then check every few seconds with short
# connections (a VPN may close one long, silent connection).
"${SSH[@]}" "${SERVER}" "touch /srv/gsauto/data/rebuild-request"
sleep 5
last=""
while :; do
  state=$("${SSH[@]}" "${SERVER}" "bash ${APP}/scripts/server/status.sh" 2>/dev/null || echo "unknown")
  case "${state}" in
    done*)
      echo "OK Published. The website on the server now runs this code."
      exit 0 ;;
    failed*)
      echo "!! The rebuild failed. Last lines of the log:"
      "${SSH[@]}" "${SERVER}" "tail -30 /srv/gsauto/data/build.log"
      exit 1 ;;
    *)
      [ "${state}" != "${last}" ] && echo "   ... ${state}"
      last="${state}" ;;
  esac
  sleep 10
done
