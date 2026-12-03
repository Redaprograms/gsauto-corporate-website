#!/usr/bin/env bash
# Publish the website to the GSAUTO server (Tencent Cloud, Hong Kong):
# copy the project, install, build and restart. Run it from VS Code
# (Terminal > Run Task… > "Website: publish to the server") or with
# `npm run deploy`, after `npm run cars:import` has made the car data.
#
# Private files never leave this computer: the stock list (.xlsx), the
# original photos (inventory/) and .env files. The server's own settings
# live in /etc/gsauto/env on the server.
set -euo pipefail

SERVER="${GSAUTO_SERVER:-ubuntu@43.161.206.169}"
KEY="${GSAUTO_KEY:-$HOME/.ssh/gsauto_server}"
APP=/srv/gsauto
SSH=(ssh -i "${KEY}" -o IdentitiesOnly=yes -o ConnectTimeout=20)

cd "$(dirname "$0")/.."

echo "→ Copying the website to ${SERVER}…"
rsync -az --delete \
  -e "${SSH[*]}" \
  --exclude '.git/' --exclude 'node_modules/' --exclude '.next/' \
  --exclude 'inventory/' --exclude '*.xlsx' --exclude '~$*' \
  --exclude '.env' --exclude '.env.*' --exclude '.claude/' \
  --exclude '.DS_Store' --exclude '*.tsbuildinfo' --exclude '车型图*/' \
  ./ "${SERVER}:${APP}/"

echo "→ Installing, building and restarting on the server (2–4 minutes)…"
"${SSH[@]}" "${SERVER}" "set -e; cd ${APP}; npm ci --no-audit --no-fund --loglevel=error; set -a; . /etc/gsauto/env; set +a; npm run build >/tmp/gsauto-build.log 2>&1 || { tail -30 /tmp/gsauto-build.log; exit 1; }; sudo systemctl restart gsauto; sleep 3; systemctl is-active gsauto"

echo "✓ Published. The website on the server now matches this computer."
