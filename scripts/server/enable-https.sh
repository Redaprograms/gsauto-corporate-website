#!/usr/bin/env bash
# Turns on HTTPS for the website, ON THE SERVER, once auto.gs.cn points to it
# (DNS "A" record to the server's address):
#
#   sudo bash /srv/gsauto/app/scripts/server/enable-https.sh [--email you@example.com] [--launch]
#
# - gets a free Let's Encrypt certificate for auto.gs.cn (and www.auto.gs.cn
#   when it points here too); it renews by itself (certbot.timer)
# - installs nginx-https.conf: every visitor ends up on https://auto.gs.cn
#   (http, www and the bare IP address are redirected)
# - with --launch: lets search engines index the site (SITE_INDEXABLE=true)
#   and rebuilds it
# Without --email, Let's Encrypt cannot warn by email if a renewal fails.
set -euo pipefail

DOMAIN=auto.gs.cn
SERVER_IP="${SERVER_IP:-43.161.206.169}"
APP=/srv/gsauto/app
SITE=/etc/nginx/sites-available/gsauto
WEBROOT=/var/www/letsencrypt
EMAIL=""
LAUNCH=false

while [ $# -gt 0 ]; do
  case "$1" in
    --email) EMAIL="$2"; shift 2 ;;
    --launch) LAUNCH=true; shift ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
done
[ "$(id -u)" -eq 0 ] || { echo "Run with sudo." >&2; exit 1; }

points_here() { getent ahostsv4 "$1" | awk '{print $1}' | grep -qx "${SERVER_IP}"; }

names=()
for name in "${DOMAIN}" "www.${DOMAIN}"; do
  if points_here "${name}"; then
    names+=(-d "${name}")
    echo "OK ${name} points to this server"
  else
    echo "-- ${name} does not point to ${SERVER_IP} yet ($(getent ahostsv4 "${name}" | awk 'NR==1{print $1}'))"
  fi
done
if ! points_here "${DOMAIN}"; then
  echo "!! ${DOMAIN} must point to ${SERVER_IP} first (DNS A record). Nothing changed." >&2
  exit 1
fi

# Let's Encrypt's check goes through the current (http) site: it must serve
# /.well-known/acme-challenge/ from the web root.
mkdir -p "${WEBROOT}"
if ! grep -q acme-challenge "${SITE}"; then
  cp "${SITE}" "${SITE}.before-https"
  cp "${APP}/scripts/server/nginx.conf" "${SITE}"
  nginx -t && systemctl reload nginx
fi

account=(--register-unsafely-without-email)
[ -n "${EMAIL}" ] && account=(-m "${EMAIL}")
certbot certonly --webroot -w "${WEBROOT}" --cert-name "${DOMAIN}" "${names[@]}" \
  --non-interactive --agree-tos "${account[@]}" --expand --keep-until-expiring \
  --deploy-hook "systemctl reload nginx"

# The HTTPS site (the previous configuration is kept to go back).
cp "${SITE}" "${SITE}.http-only"
cp "${APP}/scripts/server/nginx-https.conf" "${SITE}"
if ! nginx -t; then
  cp "${SITE}.http-only" "${SITE}"
  echo "!! The HTTPS configuration was refused; the site stays on http." >&2
  exit 1
fi
systemctl reload nginx
echo "OK https://${DOMAIN} is on"

if [ "${LAUNCH}" = true ]; then
  sed -i 's/^SITE_INDEXABLE=.*/SITE_INDEXABLE=true/' /etc/gsauto/env
  touch /srv/gsauto/data/rebuild-request
  echo "OK Search engines may now index the site; it is being rebuilt (2-4 minutes)."
fi
