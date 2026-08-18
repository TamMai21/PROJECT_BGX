# Server/Dockerfile
FROM node:18-slim

WORKDIR /app

# Install system dependencies (build tools, python3, mariadb client, libvips for sharp)
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
    ca-certificates \
    build-essential \
    python3 \
    mariadb-client \
    g++ \
    make \
    libvips-dev \
    && rm -rf /var/lib/apt/lists/*

COPY wait-for-it.sh /wait-for-it.sh
RUN sed -i 's/\r$//' /wait-for-it.sh && chmod +x /wait-for-it.sh

RUN npm install -g @babel/node @babel/core sequelize-cli

COPY package*.json ./

RUN npm config set fetch-timeout 600000 && \
    npm config set fetch-retries 5 && \
    npm install

COPY . .

COPY init/init.sql /app/init/init.sql

EXPOSE 1014 3001

COPY start.sh ./
RUN sed -i 's/\r$//' start.sh && chmod +x start.sh

CMD ["./start.sh"]
