# SCANNER/main/Scanner_BE/Dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev

COPY . .

RUN mkdir -p /app/src/config/uploads && chown -R node:node /app
USER node

EXPOSE 8386

CMD ["npm", "start"]
