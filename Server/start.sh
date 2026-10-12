#!/bin/bash
set -e

echo "Waiting for Redis..."
/wait-for-it.sh "${REDIS_HOST:-redis}:${REDIS_PORT:-6379}" -t 60

echo "Waiting for MongoDB..."
/wait-for-it.sh "${MONGO_HOST:-mongodb}:${MONGO_PORT:-27017}" -t 120

if [ "${DATA_STORE:-mongodb}" != "mongodb" ]; then
  echo "This production image supports DATA_STORE=mongodb only." >&2
  exit 1
fi

echo "Starting BGX server..."
exec npx babel-node src/server.js
