# ReactRFID_SCAN/rfid-app_FE/Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Install serve to serve static files
RUN npm install -g serve

# Expose port
EXPOSE 3002

# Start the application
CMD ["serve", "-s", "build", "-l", "3002"]