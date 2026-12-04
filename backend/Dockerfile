FROM node:22-slim AS build

WORKDIR /app
COPY package.json ./
COPY tsconfig.json ./
RUN npm install
COPY src ./src
RUN npm run build

FROM node:22-slim

# ffmpeg para unir audio+video. yt-dlp en su versión autónoma (no necesita Python).
RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg curl ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && curl -fsSL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux -o /usr/local/bin/yt-dlp \
 && chmod 0755 /usr/local/bin/yt-dlp \
 && apt-get purge -y curl && apt-get autoremove -y

WORKDIR /app
COPY --from=build /app/dist ./dist

# Usuario sin privilegios. El sistema de archivos puede ir en solo lectura (ver docker-compose.yml).
RUN useradd --system --uid 10001 --no-create-home app
USER app

ENV NODE_ENV=production PORT=8787 YTDLP_BIN=/usr/local/bin/yt-dlp
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8787)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/server.js"]
