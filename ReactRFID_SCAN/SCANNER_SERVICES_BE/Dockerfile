# ReactRFID_SCAN/SCANNER_SERVICES_BE/Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Expose port
EXPOSE 8385

# Start the application
CMD ["npm", "start"]