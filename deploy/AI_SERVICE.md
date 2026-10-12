# LEGACY Docker Compose AI notes — do not use on the production VPS

The K3s production deployment runs `plate-ai` from the Helm chart at
`deploy/helm/bgx`; it does not use the Compose profile documented below.

# License plate AI service

The Node server calls the Python FastAPI service over the private Docker network. It no longer starts a Python process for every request.

## Default deployment (web and databases only)

Keep `PLATE_AI_ENABLED=false` in `.env.deploy`, then run the existing production compose command. The AI container is not created and uses no RAM.

## Enable license plate recognition

Set `PLATE_AI_ENABLED=true` in `.env.deploy`, then start the optional profile:

```bash
docker compose --env-file .env.deploy -f docker-compose.prod.yml --profile ai up -d --build
```

Check the service from inside the Docker network:

```bash
docker compose --env-file .env.deploy -f docker-compose.prod.yml exec server \
  node -e "fetch('http://plate-ai:5000/health').then(r => r.json()).then(console.log)"
```

The container is limited to 1.5 CPU cores and 1536 MB RAM. Model loading can take up to two minutes. If the VPS becomes memory constrained, set `PLATE_AI_ENABLED=false` and start compose without `--profile ai`.
