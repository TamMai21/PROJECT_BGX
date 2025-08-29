# Server/Dockerfile
FROM node:18

WORKDIR /app

# Cài tool (thêm mysql-client thay cho mariadb-client)
RUN npm install -g @babel/node @babel/core sequelize-cli && \
    apt-get update && \
    apt-get install -y wget build-essential python3 default-mysql-client && \
    wget -O /wait-for-it.sh https://raw.githubusercontent.com/vishnubob/wait-for-it/master/wait-for-it.sh && \
    chmod +x /wait-for-it.sh && \
    rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm cache clean --force && npm install

COPY . .

COPY init/init.sql /app/init/init.sql

EXPOSE 1014

COPY start.sh ./
RUN chmod +x start.sh

CMD ["./start.sh"]
