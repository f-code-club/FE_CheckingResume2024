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

FROM install as builder

RUN bun install && bun build ./src/main.tsx --outdir ./build 

FROM nginx:alpine
COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
