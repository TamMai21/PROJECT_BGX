#!/bin/bash
set -e

echo "Waiting for MariaDB to be ready..."
/wait-for-it.sh "${DB_HOST:-mariadb-server}:${DB_PORT:-3306}" -t 60

echo "Waiting for Redis to be ready..."
/wait-for-it.sh "${REDIS_HOST:-redis-server}:${REDIS_PORT:-6379}" -t 30

echo "Waiting for MongoDB to be ready..."
/wait-for-it.sh "${MONGO_HOST:-mongo-server}:${MONGO_PORT:-27017}" -t 60

echo "All databases are ready. Running migrations..."
npx sequelize db:migrate --migrations-path src/migrations
echo "Migrations completed."

# Sau migrations: kiểm tra dữ liệu trong 1 bảng mỏ neo (ví dụ ParkingLot)
echo "Checking seed state in MariaDB (table: ParkingLot)..."
ROW_COUNT=$(mariadb \
  --host="${DB_HOST:-mariadb-server}" \
  --port="${DB_PORT:-3306}" \
  --user="${DB_USERNAME:-admin}" \
  --password="${DB_PASSWORD}" \
  --database="${DB_DATABASE_NAME:-DatabaseParking2}" \
  --skip-column-names \
  --execute="SELECT COUNT(*) FROM \`ParkingLot\`;") || ROW_COUNT=0
echo "ParkingLot row count = $ROW_COUNT"

if [ "$ROW_COUNT" -eq 0 ]; then
  echo "No data found. Importing /app/init/init.sql ..."
  mariadb \
    --protocol=TCP \
    --host="${DB_HOST:-mariadb-server}" \
    --port="${DB_PORT:-3306}" \
    --user="${DB_USERNAME:-admin}" \
    --password="${DB_PASSWORD}" \
    "${DB_DATABASE_NAME:-DatabaseParking2}" < /app/init/init.sql
  echo "Import done."
else
  echo "Data already present. Skipping init.sql import."
fi

echo "Starting server..."
exec npx babel-node src/server.js
