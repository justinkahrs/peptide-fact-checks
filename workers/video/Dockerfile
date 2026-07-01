FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends \
  ca-certificates \
  chromium \
  ffmpeg \
  fonts-liberation \
  libasound2 \
  libatk-bridge2.0-0 \
  libatk1.0-0 \
  libcups2 \
  libdbus-1-3 \
  libdrm2 \
  libgbm1 \
  libgtk-3-0 \
  libnss3 \
  libx11-xcb1 \
  libxcomposite1 \
  libxdamage1 \
  libxrandr2 \
  xdg-utils \
  && rm -rf /var/lib/apt/lists/*
ENV CHROME_PATH=/usr/bin/chromium
COPY package.json package-lock.json* tsconfig.base.json ./
COPY workers/video/package.json workers/video/package.json
COPY packages/core/package.json packages/core/package.json
RUN npm install --include-workspace-root --workspace @peptidecheck/video-worker --workspace @peptidecheck/core

FROM deps AS runner
WORKDIR /app
COPY packages/core packages/core
COPY workers/video workers/video
EXPOSE 4100
CMD ["npm", "-w", "@peptidecheck/video-worker", "run", "dev"]

