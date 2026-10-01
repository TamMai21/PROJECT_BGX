# MongoDB runtime and data import

The application runtime uses `DATA_STORE=mongodb`. Existing controllers and services keep their legacy `EC/EM/DT` response contracts, while `Server/src/data` maps their former Sequelize-shaped queries to the canonical MongoDB collections.

## Canonical collections

| File | Collection | Purpose |
| --- | --- | --- |
| `New_accounts.json` | `accounts` | Identity, profile, role and embedded wallet |
| `New_accessPolicies.json` | `accessPolicies` | Groups, route permissions and legacy role mapping |
| `New_parkingLots.json` | `parkingLots` | Parking lot capacity and state |
| `New_vehicles.json` | `vehicles` | One document per registered vehicle |
| `New_transactions.json` | `transactions` | Immutable wallet transaction records |
| `New_parkingSessions.json` | `parkingSessions` | Vehicle entry and exit sessions |

Passwords remain bcrypt hashes. Plain wallet security codes are not copied; affected wallets have `requiresSecurityReset: true`.

## Import

Run from `Server`:

```bash
npm run db:migrate:mongo
npm run db:migrate:mongo -- --apply --reset-target
npm run db:validate:mongo
```

The first command is a dry run. The second imports the reviewed `New_*.json` files. `--reset-target` clears only the six canonical target collections before inserting them.

## Runtime and rollback

The normal Compose command starts MongoDB and does not start MariaDB:

```bash
docker compose -f docker-compose.prod.yml up -d
```

MariaDB remains under the `legacy-sql` profile for a temporary rollback window:

```bash
docker compose -f docker-compose.prod.yml --profile legacy-sql up -d mariadb
```

To use the old data adapter during investigation, set `DATA_STORE=mariadb` and provide the existing MariaDB variables. Remove this rollback path only after endpoint smoke tests and count reconciliation pass on the deployment database.

## Scanner

Scanner frontend authentication uses the same HttpOnly cookie as the employee portal. Configure:

- Frontend: `REACT_APP_MAIN_API_URL`, `REACT_APP_SCANNER_API_URL`, `REACT_APP_AUTO_API_URL`
- Scanner backend: `MAIN_SERVER_URL`, `SCANNER_CLIENT_URL`, `SCANNER_ORIGIN`, `DETACH_SERVICE_URL`

The Scanner backend forwards the incoming cookie to the main API and keeps its existing `EC/EM/DT` payloads.
