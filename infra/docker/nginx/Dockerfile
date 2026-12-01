FROM nginx:1.27-alpine

RUN apk add --no-cache gettext
COPY nginx.conf /etc/nginx/nginx.conf
COPY http.conf.template /etc/nginx/templates/http.conf.template
COPY tls.conf.template /etc/nginx/templates/tls.conf.template
COPY docker-entrypoint.sh /usr/local/bin/solutekno-nginx-entrypoint
RUN chmod +x /usr/local/bin/solutekno-nginx-entrypoint

ENTRYPOINT ["/usr/local/bin/solutekno-nginx-entrypoint"]
