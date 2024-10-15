FROM oven/bun:debian AS base
WORKDIR /app

COPY . .

RUN apt-get update -y && apt-get upgrade -y \
    && apt-get install -y \
    build-essential \
    libcairo2-dev \
    libpango1.0-dev \
    libjpeg-dev \
    libgif-dev \
    librsvg2-dev 

RUN bun install

EXPOSE 3000
CMD ["bun", "run", "dev"]

