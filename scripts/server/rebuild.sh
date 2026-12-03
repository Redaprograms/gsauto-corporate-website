#!/usr/bin/env bash
# Runs ON THE SERVER, started by gsauto-rebuild.service when the admin page
# asks to publish (or by scripts/deploy.sh). It imports the cars, stores and
# photos from /srv/gsauto/data, builds the website in a separate folder and
# then switches to it: the live site stays up during the build and is down
# only for the restart (a few seconds). The previous version is kept in
# app-prev. Progress goes to data/status.json, details to data/build.log.
set -euo pipefail
umask 002

BASE=/srv/gsauto
LIVE="${BASE}/app"
NEXT="${BASE}/app-next"
PREV="${BASE}/app-prev"
DATA="${BASE}/data"
STATUS="${DATA}/status.json"
LOG="${DATA}/build.log"
REQUEST="${DATA}/rebuild-request"
START=0
START_ISO=""

# One rebuild at a time.
exec 9>"${DATA}/rebuild.lock"
flock -n 9 || exit 0

status() {
  local tmp
  tmp=$(mktemp "${DATA}/.status.XXXXXX")
  printf '{"state":"%s","step":"%s","startedAt":"%s","at":"%s"}\n' "$1" "$2" "${START_ISO}" "$(date -Is)" >"${tmp}"
  chmod 664 "${tmp}"
  mv "${tmp}" "${STATUS}"
}

run_once() {
  START=$(date +%s)
  START_ISO=$(date -Is)
  : >"${LOG}"
  status running copy

  # Fresh copy of the live site. Large folders are hard-linked (instant, no
  # extra disk); the import and the build only ever write new files there.
  rm -rf "${NEXT}"
  mkdir -p "${NEXT}/public/images" "${NEXT}/.next"
  rsync -a --exclude '/node_modules/' --exclude '/.next/' --exclude '/public/images/stock/' "${LIVE}/" "${NEXT}/"
  cp -al "${LIVE}/public/images/stock" "${NEXT}/public/images/stock"
  [ -d "${LIVE}/.next/cache" ] && cp -al "${LIVE}/.next/cache" "${NEXT}/.next/cache"
  cd "${NEXT}"
  # Same packages as the live site, unless package-lock.json changed (code update).
  if cmp -s "${LIVE}/package-lock.json" "${LIVE}/node_modules/.gsauto-lock" 2>/dev/null && cmp -s package-lock.json "${LIVE}/node_modules/.gsauto-lock"; then
    cp -al "${LIVE}/node_modules" node_modules
  else
    status running install
    npm ci --no-audit --no-fund --loglevel=error >>"${LOG}" 2>&1 || { status failed install; return 1; }
    cp package-lock.json node_modules/.gsauto-lock
  fi

  set -a
  . /etc/gsauto/env
  set +a

  # Cars, stores, news, auction lots and products as edited on the admin page (or, before the first edit,
  # the stock list from Excel).
  if [ -f "${DATA}/cars.json" ] || [ -f "${DATA}/stock/current.xlsx" ]; then
    status running import
    GSAUTO_CARS_FILE="${DATA}/cars.json" \
    GSAUTO_STOCK_FILE="${DATA}/stock/current.xlsx" \
    GSAUTO_STORES_FILE="${DATA}/stores.json" \
    GSAUTO_STORE_PHOTOS_DIR="${DATA}/store-photos" \
    GSAUTO_CONTENT_DIR="${DATA}" \
    GSAUTO_PHOTOS_DIR="${DATA}/photos" \
    GSAUTO_PHOTO_CACHE="${DATA}/photo-cache.json" \
    GSAUTO_IMPORT_REPORT="${DATA}/import-report.json" \
      npm run -s cars:import >>"${LOG}" 2>&1 || { status failed import; return 1; }
  fi

  status running build
  npm run build >>"${LOG}" 2>&1 || { status failed build; return 1; }
  # The website (user gsauto, same group) adds resized photos to this cache.
  chmod -R g+w .next

  status running switch
  rm -rf "${PREV}"
  mv "${LIVE}" "${PREV}"
  mv "${NEXT}" "${LIVE}"
  sudo systemctl restart gsauto
  status done done
}

while :; do
  run_once || exit 1
  # Changes saved while this build ran: build again so they go online too.
  if [ -f "${REQUEST}" ] && [ "$(stat -c %Y "${REQUEST}")" -gt "${START}" ]; then continue; fi
  break
done
