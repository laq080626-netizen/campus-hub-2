# Campus Hub · 静态站点镜像
# 构建: docker build -t campus-hub .
# 运行: docker run -d -p 8080:80 --name campus-hub campus-hub
FROM joseluisq/static-web-server:2

ENV SERVER_ROOT=/public \
    SERVER_PORT=80 \
    SERVER_COMPRESSION=true \
    SERVER_COMPRESSION_LEVEL=fast \
    SERVER_CACHE_CONTROL_HEADERS=true \
    SERVER_LOG_LEVEL=info

COPY index.html home.html /public/
COPY assets /public/assets/

EXPOSE 80
