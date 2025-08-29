#!/bin/bash
set -e

echo "Waiting for MariaDB to be ready..."
/wait-for-it.sh mariadb-server:3306 -t 60 --strict -- echo "MariaDB is ready"

echo "Waiting for Redis to be ready..."
/wait-for-it.sh redis-server:6379 -t 30 --strict -- echo "Redis is ready"

echo "Waiting for MongoDB to be ready..."
/wait-for-it.sh mongo-server:27017 -t 60 --strict -- echo "MongoDB is ready"

echo "All databases are ready. Running migrations..."
npx sequelize db:migrate --migrations-path src/migrations
echo "Migrations completed."

# Sau migrations: kiểm tra dữ liệu trong 1 bảng mỏ neo (ví dụ ParkingLot)
echo "Checking seed state in MariaDB (table: ParkingLot)..."
ROW_COUNT=$(mariadb -hmariadb-server -uadmin -padminpassword123 -D DatabaseParking2 -Nse "SELECT COUNT(*) FROM \`ParkingLot\`;") || ROW_COUNT=0
echo "ParkingLot row count = $ROW_COUNT"

if [ "$ROW_COUNT" -eq 0 ]; then
  echo "No data found. Importing /app/init/init.sql ..."
  mariadb --protocol=TCP -hmariadb-server -uadmin -padminpassword123 DatabaseParking2 < /app/init/init.sql
  echo "Import done."
else
  echo "Data already present. Skipping init.sql import."
fi

echo "Starting server..."
npm start
