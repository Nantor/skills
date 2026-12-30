FROM docker.io/library/python:3.13-alpine
WORKDIR /site
COPY index.html /site/index.html
USER 65534:65534
EXPOSE 8080
HEALTHCHECK --interval=3s --timeout=2s --start-period=3s --retries=5 \
    CMD ["python", "-B", "-c", "import http.client, sys; c = http.client.HTTPConnection('127.0.0.1', 8080, timeout=1); c.request('GET', '/'); sys.exit(c.getresponse().status != 200)"]
CMD ["python", "-B", "-m", "http.server", "8080", "--bind", "0.0.0.0", "--directory", "/site"]
