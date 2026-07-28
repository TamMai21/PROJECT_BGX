# Server/Dockerfile
FROM node:18

WORKDIR /app

# Cài tool và dependencies cho sharp
RUN npm install -g @babel/node @babel/core sequelize-cli && \
    apt-get update && \
    apt-get install -y \
    wget \
    build-essential \
    python3 \
    default-mysql-client \
    g++ \
    make \
    libvips-dev \
    && wget -O /wait-for-it.sh https://raw.githubusercontent.com/vishnubob/wait-for-it/master/wait-for-it.sh && \
    chmod +x /wait-for-it.sh && \
    rm -rf /var/lib/apt/lists/*

COPY package*.json ./

# Tăng timeout và retry cho npm, sau đó cài đặt
RUN npm config set fetch-timeout 600000 && \
    npm config set fetch-retries 5 && \
    npm cache clean --force && \
    npm install

COPY . .

COPY init/init.sql /app/init/init.sql

EXPOSE 1014

COPY start.sh ./
RUN sed -i 's/\r$//' start.sh && chmod +x start.sh

CMD ["./start.sh"]