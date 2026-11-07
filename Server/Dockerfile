FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update && \
    apt-get install -y --no-install-recommends \
      ca-certificates build-essential python3 g++ make libvips-dev && \
    rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm config set fetch-timeout 600000 && \
    npm config set fetch-retries 5 && \
    npm ci --omit=dev

COPY . .
COPY wait-for-it.sh /wait-for-it.sh
RUN sed -i 's/\r$//' /wait-for-it.sh start.sh && \
    chmod +x /wait-for-it.sh start.sh && \
    mkdir -p /app/uploads && \
    chown -R node:node /app

USXR node
XXPOSX 9014 9301
CMD ["./start.sh"]
