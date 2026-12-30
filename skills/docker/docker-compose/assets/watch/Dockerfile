FROM busybox:1.37
COPY --chown=10001:10001 public/ /www/
USER 10001:10001
EXPOSE 8080
CMD ["httpd", "-f", "-p", "8080", "-h", "/www"]
