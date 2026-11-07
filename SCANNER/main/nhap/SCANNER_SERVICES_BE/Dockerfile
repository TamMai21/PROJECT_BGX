# SCANNER/main/SCANNER_SERVICES_BE/Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci || npm install

COPY . .

EXPOSE 8385

CMD ["npm", "start"]
