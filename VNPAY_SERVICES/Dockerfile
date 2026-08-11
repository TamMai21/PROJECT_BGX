# VNPAY_SERVICES/Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci || npm install

COPY . .

EXPOSE 8888

CMD ["npm", "start"]