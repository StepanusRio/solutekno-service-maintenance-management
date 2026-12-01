#!/bin/sh
set -eu

if [ -n "${APP_DOMAIN:-}" ] && \
   [ -s "/etc/letsencrypt/live/${APP_DOMAIN}/fullchain.pem" ] && \
   [ -s "/etc/letsencrypt/live/${APP_DOMAIN}/privkey.pem" ]; then
    export APP_DOMAIN
    envsubst '${APP_DOMAIN}' \
      < /etc/nginx/templates/tls.conf.template \
      > /etc/nginx/conf.d/default.conf
    echo "Nginx configured for HTTPS: ${APP_DOMAIN}"
else
    export NGINX_SERVER_NAME="${APP_DOMAIN:-_}"
    envsubst '${NGINX_SERVER_NAME}' \
      < /etc/nginx/templates/http.conf.template \
      > /etc/nginx/conf.d/default.conf
    echo "Nginx configured for HTTP (IP/testing or certificate not issued yet)."
fi

nginx -t

# Reload periodically so renewed Let's Encrypt certificates are picked up.
(
  while :; do
    sleep 6h
    nginx -t && nginx -s reload
  done
) &

exec nginx -g 'daemon off;'
