# LEGACY Docker Compose deployment — do not use on the production VPS

Production now uses K3s, Helm, Argo CD and GitHub Actions. Follow
`deploy/K3S_DEPLOYMENT.md`. The instructions below are retained only as a
historical reference for the old Compose deployment.

# BGX temporary VPS deployment

This deployment runs independently from PC Store and exposes only loopback
ports. Host Nginx owns ports 80/443 and routes the two Smart Parking domains.

## Domains

- Client: `smartpark.cellvany.id.vn`
- Employee: `employee.smartpark.cellvany.id.vn`

Both sites proxy `/api`, `/order`, `/uploads` and `/socket.io` to the same
backend. No public database or API port is required.

## 1. DNS

Create two Cloudflare A records pointing to the VPS:

```text
smartpark           A  163.61.183.137
employee.smartpark  A  163.61.183.137
```

## 2. Secrets

```bash
cd /home/deploy/deploy-bgx
cp .env.deploy.example .env.deploy
cp Server/.env.production.example Server/.env
chmod 600 .env.deploy Server/.env
```

Generate values instead of reusing repository or GitHub credentials:

```bash
openssl rand -hex 24
openssl rand -hex 24
openssl rand -hex 48
```

Put the generated values in `.env.deploy`. Use only URL-safe characters for
the MongoDB password because it is embedded in a connection URI.

## 3. Validate and build

```bash
docker compose --env-file .env.deploy -f docker-compose.prod.yml config --quiet
docker compose --env-file .env.deploy -f docker-compose.prod.yml build server
docker compose --env-file .env.deploy -f docker-compose.prod.yml build user
docker compose --env-file .env.deploy -f docker-compose.prod.yml build manager
docker compose --env-file .env.deploy -f docker-compose.prod.yml up -d
docker compose --env-file .env.deploy -f docker-compose.prod.yml ps
docker compose --env-file .env.deploy -f docker-compose.prod.yml logs --tail=200 server
```

Build images one at a time on the 8 GiB VPS to reduce temporary memory use.

## 4. Restore the initial MongoDB data

Run this once on a new empty MongoDB volume:

```bash
docker compose --env-file .env.deploy -f docker-compose.prod.yml \
  cp data-db/db_new/mongo_backup_DatabaseParking2/. mongodb:/restore

docker compose --env-file .env.deploy -f docker-compose.prod.yml \
  exec mongodb sh -lc 'mongorestore \
    --username "$MONGO_INITDB_ROOT_USERNAME" \
    --password "$MONGO_INITDB_ROOT_PASSWORD" \
    --authenticationDatabase admin \
    --db DatabaseParking2 /restore'
```

The Server startup script runs MariaDB migrations and imports
`Server/init/init.sql` only when the anchor table is empty.

## 5. Host Nginx

```bash
sudo cp deploy/nginx/smartpark.conf /etc/nginx/sites-available/smartpark
sudo ln -s /etc/nginx/sites-available/smartpark /etc/nginx/sites-enabled/smartpark
sudo nginx -t
sudo systemctl reload nginx
```

If the symlink already exists, do not recreate it. Test HTTP and then issue
the certificate:

```bash
curl -I http://smartpark.cellvany.id.vn
curl -I http://employee.smartpark.cellvany.id.vn

sudo certbot --nginx \
  -d smartpark.cellvany.id.vn \
  -d employee.smartpark.cellvany.id.vn
```

## 6. Verify

```bash
curl -I https://smartpark.cellvany.id.vn
curl -I https://employee.smartpark.cellvany.id.vn
curl -I https://cellvany.id.vn
curl -fsS https://api-pcstore.cellvany.id.vn/actuator/health
docker stats --no-stream
free -h
df -h /
```

## Updating

```bash
cd /home/deploy/deploy-bgx
git pull --ff-only origin prod
docker compose --env-file .env.deploy -f docker-compose.prod.yml build server
docker compose --env-file .env.deploy -f docker-compose.prod.yml build user
docker compose --env-file .env.deploy -f docker-compose.prod.yml build manager
docker compose --env-file .env.deploy -f docker-compose.prod.yml up -d
```

Do not run `down -v`; the `-v` option deletes the MariaDB, MongoDB, Redis and
uploads volumes.
