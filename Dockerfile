FROM oven/bun:debian AS base
WORKDIR /app

COPY . .

FROM base AS install

RUN apt-get update -y && apt-get upgrade -y \
    && apt-get install -y \
    build-essential \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev

FROM install AS builder

RUN bun install

FROM builder AS deploy
EXPOSE 5173
CMD ["bun", "run", "dev", "--host"]
